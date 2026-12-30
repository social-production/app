use crate::core::ribosome::real_ribosome::WasmBackend;
use holo_hash::WasmHash;
use holochain_state::wasm::WasmStore;
use holochain_types::prelude::DnaWasm;
use holochain_wasmer_host::module::ModuleBuilder;
use std::collections::{HashMap, HashSet};
use std::fmt::Debug;
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};
use wasmer::Engine;

pub(crate) fn make_module_cache(backend: WasmBackend, wasm_store: WasmStore) -> ModuleCache {
    match backend {
        #[cfg(feature = "wasmer-sys-cranelift")]
        WasmBackend::Cranelift => ModuleCache::new(
            wasm_store,
            holochain_wasmer_host::module::sys::make_cranelift_engine,
            holochain_wasmer_host::module::sys::make_runtime_engine,
        ),
        #[cfg(feature = "wasmer-sys-llvm")]
        WasmBackend::Llvm => ModuleCache::new(
            wasm_store,
            holochain_wasmer_host::module::sys::make_llvm_engine,
            holochain_wasmer_host::module::sys::make_runtime_engine,
        ),
        #[cfg(feature = "wasmer-wasmi")]
        WasmBackend::Wasmi => ModuleCache::new_with_builder(wasm_store, None),
    }
}

/// Social Production patch (ADR 0193): run `work` behind everything else. On a thread of its own,
/// since a thread can't raise its priority again; the compiler's threads start from it and take
/// that on.
fn behind<T: Send>(work: impl FnOnce() -> T + Send) -> T {
    std::thread::scope(|scope| {
        let working = scope.spawn(|| {
            step_back();
            work()
        });
        match working.join() {
            Ok(done) => done,
            Err(panic) => std::panic::resume_unwind(panic),
        }
    })
}

/// Give this thread a low priority.
#[cfg(any(target_os = "linux", target_os = "android"))]
#[allow(unsafe_code)]
fn step_back() {
    const NICE: i32 = 10;
    // SAFETY: it takes no pointers, 0 names this thread, and being refused changes nothing.
    unsafe {
        libc::setpriority(libc::PRIO_PROCESS, 0, NICE);
    }
}

/// Elsewhere the system decides.
#[cfg(not(any(target_os = "linux", target_os = "android")))]
fn step_back() {}

/// Social Production patch (ADR 0208): compiled code that came inside the app.
#[derive(Debug, Clone, Copy)]
pub struct Shipped {
    /// Whether there is any for this zome.
    pub has: fn(&WasmHash) -> bool,
    /// It, or `None` when it is damaged. It may take a while (unpacking).
    pub code: fn(&WasmHash) -> Option<bytes::Bytes>,
}

/// Set by the app before its conductor starts; without it every zome is compiled here.
pub static SHIPPED: std::sync::OnceLock<Shipped> = std::sync::OnceLock::new();

/// A module cache for working with WASM modules more efficiently.
#[derive(Debug)]
pub struct ModuleCache {
    /// In memory cache for WASM modules.
    cache: moka::future::Cache<WasmHash, Arc<wasmer::Module>>,

    /// The WASM store for source code and serialized modules.
    wasm_store: WasmStore,

    /// Builder for WASM modules.
    ///
    /// It includes the runtime engine that must live as long as the module,
    /// so we keep it in the cache and use for all modules.
    builder: Option<Arc<ModuleBuilder>>,

    /// Social Production patch (ADR 0193): compiles somebody waits for, and when the last ended.
    needed: Mutex<(usize, Option<Instant>)>,

    /// Social Production patch (ADR 0193): how many compiles somebody waits for run at once.
    turns: Arc<tokio::sync::Semaphore>,

    /// Social Production patch (ADR 0193): the zome being compiled ahead, and held while it is.
    ahead: Mutex<Option<WasmHash>>,
    under_way: tokio::sync::Mutex<()>,

    /// Social Production patch (ADR 0193): what each zome that isn't compiled yet offers.
    offered: Mutex<HashMap<WasmHash, Arc<HashSet<String>>>>,
}

/// Social Production patch (ADR 0193): how long nobody must have waited for a compile before one is
/// made ahead. A network's first call compiles all its zomes in a row.
const QUIET: Duration = Duration::from_secs(2);

/// Social Production patch (ADR 0193): one compile keeps about four cores busy. Side by side on fewer
/// they all end late, and the first zome a page needs waits for the ones it needs later.
fn at_once() -> usize {
    std::thread::available_parallelism().map_or(1, |cores| (cores.get() / 4).max(1))
}

/// Social Production patch (ADR 0193): a compile somebody waits for, counted while it lasts.
struct Needed<'a>(&'a ModuleCache);

impl<'a> Needed<'a> {
    fn start(cache: &'a ModuleCache) -> Self {
        cache.needed.lock().expect("poisoned").0 += 1;
        Self(cache)
    }
}

impl Drop for Needed<'_> {
    fn drop(&mut self) {
        let mut needed = self.0.needed.lock().expect("poisoned");
        needed.0 -= 1;
        needed.1 = Some(Instant::now());
    }
}

/// Social Production patch (ADR 0193): the zome being compiled ahead, until this is dropped.
struct Ahead<'a>(&'a ModuleCache);

impl<'a> Ahead<'a> {
    fn start(cache: &'a ModuleCache, wasm_hash: &WasmHash) -> Self {
        *cache.ahead.lock().expect("poisoned") = Some(wasm_hash.clone());
        Self(cache)
    }
}

impl Drop for Ahead<'_> {
    fn drop(&mut self) {
        *self.0.ahead.lock().expect("poisoned") = None;
    }
}

impl ModuleCache {
    #[cfg_attr(feature = "wasmer-wasmi", allow(unused))]
    fn new(
        wasm_store: WasmStore,
        make_engine: fn() -> Engine,
        make_runtime_engine: fn() -> Engine,
    ) -> Self {
        Self::new_with_builder(
            wasm_store,
            Some(Arc::new(ModuleBuilder::new(
                make_engine,
                make_runtime_engine,
            ))),
        )
    }

    fn new_with_builder(wasm_store: WasmStore, builder: Option<Arc<ModuleBuilder>>) -> Self {
        // Social Production patch (ADR 0053): no time-to-idle. An evicted module is reloaded
        // into wasmer's shared engine, which never frees code, so idle eviction leaked memory.
        let cache = moka::future::CacheBuilder::new(64).build();

        Self {
            cache,
            wasm_store,
            builder,
            needed: Mutex::default(),
            turns: Arc::new(tokio::sync::Semaphore::new(at_once())),
            ahead: Mutex::default(),
            under_way: tokio::sync::Mutex::default(),
            offered: Mutex::default(),
        }
    }

    /// Get a WASM module.
    ///
    /// Attempts to retrieve the module from the in-memory cache. If the module is not in the cache
    /// it tries to load a serialized module that has been compiled previously and construct a
    /// module from that and add it to the in-memory cache. Otherwise, it attempts to load WASM
    /// source code and compile it, adding to both the database and in-memory cache.
    pub(super) async fn get(
        &self,
        wasm_hash: &WasmHash,
    ) -> Result<Arc<wasmer::Module>, wasmer::RuntimeError> {
        self.cache.try_get_with(wasm_hash.clone(), async {
            if let Some(builder) = self.builder.clone() {
                if let Some(module) = Self::load_shipped(&builder, wasm_hash).await {
                    return Ok(module);
                }
                // Wasm is not cached in memory, so try to load an already built module from the database
                if let Some(module) = self.load_compiled(&builder, wasm_hash).await? {
                    return Ok(module);
                }

                // Attempt to load the WASM source code and populate the cache that way
                self.get_from_source(wasm_hash).await
            } else {
                #[cfg(not(feature = "wasmer-wasmi"))]
                panic!("Missing builder");

                #[cfg(feature = "wasmer-wasmi")]
                self.get_interpreted(wasm_hash).await
            }
        }).await.map_err(|e| (*e).clone())
    }

    /// Social Production patch (ADR 0208): the module that came with the app. Refused by wasmer when
    /// this processor lacks something it uses; then, or damaged, the zome is compiled as before.
    async fn load_shipped(
        builder: &Arc<ModuleBuilder>,
        wasm_hash: &WasmHash,
    ) -> Option<Arc<wasmer::Module>> {
        let shipped = SHIPPED.get().filter(|shipped| (shipped.has)(wasm_hash))?;
        let (builder, hash) = (builder.clone(), wasm_hash.clone());
        let loading = tokio::task::spawn_blocking(move || {
            let code = (shipped.code)(&hash).ok_or_else(|| "damaged".to_string())?;
            let module = builder.from_serialized_module(code);
            module.map_err(|e| e.to_string())
        });
        match loading.await.map_err(|e| e.to_string()).and_then(|m| m) {
            Ok(module) => Some(module),
            Err(err) => {
                tracing::warn!(%err, ?wasm_hash, "the compiled zome in the app can't be used here");
                None
            }
        }
    }

    /// The module compiled earlier and kept in the database. (A function of its own for ADR 0193.)
    async fn load_compiled(
        &self,
        builder: &ModuleBuilder,
        wasm_hash: &WasmHash,
    ) -> Result<Option<Arc<wasmer::Module>>, wasmer::RuntimeError> {
        let store = self.wasm_store.as_read();
        let maybe_serialized = store.get_compiled(wasm_hash).await.map_err(|err| {
            tracing::error!(?err, "Failed to read compiled module from the database");
            wasmer::RuntimeError::new(format!(
                "Failed to read compiled module from the database: {err}"
            ))
        })?;
        let Some(serialized) = maybe_serialized else {
            return Ok(None);
        };
        match builder.from_serialized_module(serialized) {
            Ok(module) => {
                // The serialized module was found, but is not currently cached, so add it to the
                // in memory cache.
                self.cache.insert(wasm_hash.clone(), module.clone()).await;
                Ok(Some(module))
            }
            Err(err) => {
                tracing::info!(?err, ?wasm_hash, "Invalid compiled, serialized module found in the database. Attempting recovery");
                Ok(None)
            }
        }
    }

    /// Social Production patch (ADR 0193): whether the zome surely has no function of this name.
    /// Read from its source, so asking costs no compile. Unsure (`false`) when it is loaded
    /// already, since the module answers that itself, and when the source can't be read.
    pub(super) async fn surely_lacks(&self, wasm_hash: &WasmHash, function: &str) -> bool {
        let known = self.offered.lock().expect("poisoned").get(wasm_hash).cloned();
        let offered = match known {
            Some(offered) => offered,
            None => {
                if self.cache.contains_key(wasm_hash) {
                    return false;
                }
                let Ok(Some(source)) = self.wasm_store.as_read().get(wasm_hash).await else {
                    return false;
                };
                let Some(names) = super::exports::functions(&source.content.code) else {
                    return false;
                };
                let names = Arc::new(names);
                let mut offered = self.offered.lock().expect("poisoned");
                offered.insert(wasm_hash.clone(), names.clone());
                names
            }
        };
        !offered.contains(function)
    }

    /// Social Production patch (ADR 0193): wait until nobody waits for a compile, which would take
    /// longer with another one beside it.
    pub(crate) async fn quiet(&self) {
        loop {
            {
                let (running, ended) = *self.needed.lock().expect("poisoned");
                if running == 0 && ended.is_none_or(|at| at.elapsed() >= QUIET) {
                    return;
                }
            }
            tokio::time::sleep(QUIET / 4).await;
        }
    }

    /// Social Production patch (ADR 0193): compile `source` in the background and store the result
    /// for the first call to load. A call that needs this very zome meanwhile waits for the rest of it
    /// ([`Self::get_from_source`]). Whether there was a need.
    pub(crate) async fn compile_behind(
        &self,
        wasm_hash: &WasmHash,
        source: DnaWasm,
    ) -> Result<bool, wasmer::RuntimeError> {
        let Some(builder) = self.builder.clone() else {
            return Ok(false); // interpreted: there is nothing to compile
        };
        // Social Production patch (ADR 0208): it came with the app.
        if SHIPPED.get().is_some_and(|shipped| (shipped.has)(wasm_hash)) {
            return Ok(false);
        }
        let _under_way = self.under_way.lock().await;
        let _ahead = Ahead::start(self, wasm_hash);
        let compiling = tokio::task::spawn_blocking(move || {
            behind(|| {
                let module = builder.from_binary(&source.code)?;
                let serialized = module.serialize();
                serialized.map_err(|e| wasmer::RuntimeError::new(e.to_string()))
            })
        });
        let serialized = compiling
            .await
            .map_err(|e| wasmer::RuntimeError::new(e.to_string()))??;
        self.wasm_store
            .put_compiled(wasm_hash.clone(), serialized)
            .await
            .map_err(|e| wasmer::RuntimeError::new(e.to_string()))?;
        Ok(true)
    }

    #[allow(dead_code)] // Social Production patch (ADR 0053): genesis no longer evicts.
    pub(super) async fn evict_from_memory_cache(&self, wasm_hash: &WasmHash) {
        self.cache.invalidate(wasm_hash).await;
    }

    #[cfg(feature = "wasmer-wasmi")]
    async fn get_interpreted(
        &self,
        wasm_hash: &WasmHash,
    ) -> Result<Arc<wasmer::Module>, wasmer::RuntimeError> {
        // Read the original source code for this WASM from the database.
        let maybe_code = self
            .wasm_store
            .as_read()
            .get(wasm_hash)
            .await
            .map_err(|err| {
                tracing::error!(?err, "Failed to read WASM source code from the database");
                wasmer::RuntimeError::new(format!(
                    "Failed to read WASM source code from the database: {err}"
                ))
            })?;

        let Some(source) = maybe_code else {
            tracing::warn!(
                ?wasm_hash,
                "No source code found in the database, cannot populate the cache"
            );
            return Err(wasmer::RuntimeError::new("Missing WASM source"));
        };

        let module = holochain_wasmer_host::module::wasmi::build_module(&source.content.code)?;

        // Cache the module for the next use.
        self.cache.insert(wasm_hash.clone(), module.clone()).await;

        Ok(module)
    }

    /// Check whether the specified WASM module is current cached in-memory.
    #[cfg(feature = "test_utils")]
    pub fn is_in_memory_cache(&self, wasm_hash: &WasmHash) -> bool {
        self.cache.contains_key(wasm_hash)
    }

    /// Check whether a compiled WASM has been serialized and stored.
    #[cfg(feature = "test_utils")]
    pub async fn is_compiled_wasm_stored(
        &self,
        wasm_hash: &WasmHash,
    ) -> holochain_state::prelude::StateQueryResult<bool> {
        self.wasm_store.as_read().contains_compiled(wasm_hash).await
    }

    /// Load the module from its stored source code.
    ///
    /// If it can be loaded, then try to compile it. If that succeeds then attempt to serialize the
    /// compiled module and persist that. That should avoid the need to hit this function for the
    /// same WASM in the future.
    async fn get_from_source(
        &self,
        wasm_hash: &WasmHash,
    ) -> Result<Arc<wasmer::Module>, wasmer::RuntimeError> {
        // Read the original source code for this WASM from the database.
        let _needed = Needed::start(self);

        // Social Production patch (ADR 0193): taken in the order they were asked for. The zome may be
        // ready by then. When it is being compiled ahead, what is left of that is less than all of
        // it, and nobody else's turn slows it down.
        let turn = self.turns.clone().acquire_owned().await;
        let turn = turn.map_err(|e| wasmer::RuntimeError::new(e.to_string()))?;
        let is_ahead = self.ahead.lock().expect("poisoned").as_ref() == Some(wasm_hash);
        if is_ahead {
            drop(self.under_way.lock().await);
        }
        let builder = self.builder.clone().expect("Missing builder");
        if let Some(module) = self.load_compiled(&builder, wasm_hash).await? {
            return Ok(module);
        }

        let maybe_code = self
            .wasm_store
            .as_read()
            .get(wasm_hash)
            .await
            .map_err(|err| {
                tracing::error!(?err, "Failed to read WASM source code from the database");
                wasmer::RuntimeError::new(format!(
                    "Failed to read WASM source code from the database: {err}"
                ))
            })?;

        let Some(source) = maybe_code else {
            tracing::warn!(
                ?wasm_hash,
                "No source code found in the database, cannot populate the cache"
            );
            return Err(wasmer::RuntimeError::new("Missing WASM source"));
        };

        // Social Production patch (ADR 0208): the app's log says when somebody waits for this.
        tracing::info!(?wasm_hash, "compiling a zome that is needed now");
        // Run the compile step, on a thread where blocking is acceptable.
        let module = match tokio::task::spawn_blocking({
            let builder = builder.clone();
            move || {
                // Compile the module
                let module = builder.from_binary(&source.code);
                drop(turn);
                module
            }
        })
        .await
        {
            Ok(Ok(module)) => module,
            Ok(Err(err)) => return Err(err),
            Err(err) => {
                tracing::error!(
                    ?err,
                    "Blocking call for the module compile operation failed"
                );
                return Err(wasmer::RuntimeError::new(
                    "Blocking call for the module compile operation failed",
                ));
            }
        };

        // Attempt to serialize the module and store the result so that it can be re-used when it is
        // next requested.
        let serialized = match module.serialize() {
            Ok(serialized) => {
                if let Err(err) = self
                    .wasm_store
                    .put_compiled(wasm_hash.clone(), serialized.clone())
                    .await
                {
                    tracing::error!(
                        ?err,
                        ?wasm_hash,
                        "Failed to write WASM source code to database"
                    );
                }
                serialized
            }
            Err(err) => {
                tracing::error!(?err, "Failed to serialize WASM module after building, the module will be rebuilt again next time it is requested");
                return Err(wasmer::RuntimeError::new(
                    "Failed to build WASM source code",
                ));
            }
        };

        // Round trip the wasmer Module through serialization.
        //
        // A new middleware per module is required, hence a new engine
        // per module is needed too. Serialization allows for uncoupling
        // the module from the engine that was used for compilation.
        // After that another engine can be used to deserialize the
        // module again. The engine has to live as long as the module to
        // prevent memory access out of bounds errors.
        //
        // This procedure facilitates caching of modules that can be
        // instantiated with fresh stores free from state. Instance
        // creation is highly performant which makes caching of instances
        // and stores unnecessary.
        //
        // See https://github.com/wasmerio/wasmer/discussions/3829#discussioncomment-5790763
        let module = builder.from_serialized_module(serialized)?;

        self.cache.insert(wasm_hash.clone(), module.clone()).await;

        Ok(module)
    }
}

// Note that the cache would not be in use with WASMI
#[cfg(all(test, feature = "test_utils"))]
mod tests {
    use super::*;

    /// Social Production patch (ADR 0193).
    #[test]
    #[cfg(target_os = "linux")]
    #[allow(unsafe_code)]
    fn work_behind_has_a_low_priority_and_leaves_the_caller_as_it_was() {
        // SAFETY: it takes no pointers and only reads this thread's own priority.
        let nice = || unsafe { libc::getpriority(libc::PRIO_PROCESS, 0) };
        let before = nice();
        let inherited = behind(|| std::thread::spawn(nice).join().unwrap());
        assert_eq!(inherited, before.max(10), "its own threads take it on");
        assert_eq!(nice(), before);
    }

    use holo_hash::HasHash;
    use holochain_types::prelude::{DnaWasm, DnaWasmHashed};
    use holochain_wasm_test_utils::TestWasm;

    #[cfg(any(feature = "wasmer-sys-cranelift", feature = "wasmer-sys-llvm"))]
    #[tokio::test(flavor = "multi_thread")]
    async fn cache_real_wasm() {
        let store = WasmStore::test_new();
        let dna_wasm: DnaWasm = TestWasm::Foo.into();
        let dna_wasm = DnaWasmHashed::from_content(dna_wasm).await;
        let wasm_hash = dna_wasm.as_hash().clone();

        // Save the test DNA into the database.
        store.put(dna_wasm).await.unwrap();

        let cache = make_module_cache(WasmBackend::new(), store);

        // Check that the cache is initially empty
        let in_memory_cache = cache.is_in_memory_cache(&wasm_hash);
        assert!(!in_memory_cache);
        let compiled_stored = cache.is_compiled_wasm_stored(&wasm_hash).await.unwrap();
        assert!(!compiled_stored);

        cache.get(&wasm_hash).await.unwrap();

        // Check that the cache is now populated
        let in_memory_cache = cache.is_in_memory_cache(&wasm_hash);
        assert!(in_memory_cache);
        let compiled_stored = cache.is_compiled_wasm_stored(&wasm_hash).await.unwrap();
        assert!(compiled_stored);
    }

    #[cfg(any(feature = "wasmer-sys-cranelift", feature = "wasmer-sys-llvm"))]
    #[tokio::test(flavor = "multi_thread")]
    async fn invalid_wasm_in_database() {
        let store = WasmStore::test_new();
        let dna_wasm = DnaWasm::new_invalid();
        let dna_wasm = DnaWasmHashed::from_content(dna_wasm).await;
        let wasm_hash = dna_wasm.as_hash().clone();

        // Save the invalid DNA into the database.
        store.put(dna_wasm).await.unwrap();

        let cache = make_module_cache(WasmBackend::new(), store);

        let result = cache.get(&wasm_hash).await;
        assert!(result.is_err());
    }

    #[cfg(any(feature = "wasmer-sys-cranelift", feature = "wasmer-sys-llvm"))]
    #[tokio::test(flavor = "multi_thread")]
    async fn invalid_built_wasm() {
        let store = WasmStore::test_new();
        let dna_wasm: DnaWasm = TestWasm::Foo.into();
        let dna_wasm = DnaWasmHashed::from_content(dna_wasm).await;
        let wasm_hash = dna_wasm.as_hash().clone();

        // Save the DNA into the database.
        store.put(dna_wasm).await.unwrap();

        // Put an invalid compiled result into the database
        store
            .put_compiled(wasm_hash.clone(), bytes::Bytes::new())
            .await
            .unwrap();

        let cache = make_module_cache(WasmBackend::new(), store);

        // Should fail to use the invalid, cached value and replace it.
        cache.get(&wasm_hash).await.unwrap();

        // Check that the compiled module we're storing isn't empty. I.e. has been replaced.
        let compiled = cache
            .wasm_store
            .as_read()
            .get_compiled(&wasm_hash)
            .await
            .unwrap()
            .unwrap();
        assert!(!compiled.is_empty());
    }

    // Note that caching modules was previously judged to be low value because it's fast to
    // instantiate from WASM - but that means loading the blob from the database on every call.
    #[cfg(feature = "wasmer-wasmi")]
    #[tokio::test(flavor = "multi_thread")]
    async fn cache_wasmi_module() {
        let store = WasmStore::test_new();
        let dna_wasm: DnaWasm = TestWasm::Foo.into();
        let dna_wasm = DnaWasmHashed::from_content(dna_wasm).await;
        let wasm_hash = dna_wasm.as_hash().clone();

        // Save the DNA into the database.
        store.put(dna_wasm).await.unwrap();

        let cache = make_module_cache(WasmBackend::new(), store);

        cache.get(&wasm_hash).await.unwrap();

        // Should be cached in memory
        let in_memory_cached = cache.is_in_memory_cache(&wasm_hash);
        assert!(in_memory_cached);

        // Should not be cached in the compiled table
        let compiled_stored = cache.is_compiled_wasm_stored(&wasm_hash).await.unwrap();
        assert!(!compiled_stored);
    }
}
