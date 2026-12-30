//! The compiler, set up as Holochain sets it up on the device (`holochain_wasmer_host`), for a
//! computer we name.

use std::sync::Arc;

use anyhow::{anyhow, ensure};
use holochain_wasmer_host::module::sys::{make_runtime_engine, WASM_METERING_LIMIT};
use holochain_wasmer_host::module::ModuleBuilder;
use wasmer::sys::{BaseTunables, CompilerConfig, Cranelift, EngineBuilder, NativeEngineExt};
use wasmer::sys::{CpuFeature, Target};
use wasmer::wasmparser::Operator;
use wasmer::{Engine, Module};
use wasmer_compiler::serialize::{MetadataHeader, SerializableModule};
use wasmer_middlewares::Metering;

/// What the code may use. Every 64-bit PC since about 2011 has these, every 64-bit ARM has NEON.
/// The code says what it needs and wasmer refuses it on a processor without that, which then
/// compiles for itself as before.
const PC: [&str; 6] = ["sse2", "sse3", "ssse3", "sse4.1", "sse4.2", "popcnt"];
const ARM: [&str; 1] = ["neon"];

const WASMER: &[u8; 16] = b"wasmer-universal";

pub fn for_target(zome: &[u8], target: &str) -> anyhow::Result<Vec<u8>> {
    let mut features = CpuFeature::set();
    let uses = if target.starts_with("x86_64-") {
        &PC[..]
    } else {
        ensure!(
            target.starts_with("aarch64-"),
            "no compiled code for {target}"
        );
        &ARM[..]
    };
    for name in uses {
        features.insert(name.parse()?);
    }
    let triple = target.parse().map_err(|e| anyhow!("{target}: {e}"))?;
    let engine = engine(Some(Target::new(triple, features)));
    smaller(&Module::new(&engine, zome)?.serialize()?)
}

/// As [`for_target`], but only on a computer of that kind, so its own system's rules are used.
pub fn on_this_computer(zome: &[u8], target: &str) -> anyhow::Result<Vec<u8>> {
    let here = Target::default();
    let named: wasmer::sys::Triple = target.parse().map_err(|e| anyhow!("{target}: {e}"))?;
    ensure!(
        *here.triple() == named,
        "this computer is {}",
        here.triple()
    );
    for_target(zome, target)
}

/// The device's own engine takes it.
pub fn loads(code: &[u8]) -> anyhow::Result<()> {
    let device = ModuleBuilder::new(|| engine(None), make_runtime_engine);
    device.from_serialized_module(code.to_vec().into())?;
    Ok(())
}

fn engine(target: Option<Target>) -> Engine {
    let mut compiler = Cranelift::default();
    compiler.canonicalize_nans(true);
    let each = |_: &Operator| -> u64 { 1 };
    compiler.push_middleware(Arc::new(Metering::new(WASM_METERING_LIMIT, each)));
    let mut engine: Engine = EngineBuilder::new(compiler)
        .set_target(target)
        .engine()
        .into();
    engine.set_tunables(BaseTunables {
        static_memory_bound: 0x4000.into(),
        static_memory_offset_guard_size: 0x1_0000,
        dynamic_memory_offset_guard_size: 0x1_0000,
    });
    engine
}

/// Without the table from each machine instruction to its place in the zome's source: over a third
/// of the size, and used only for the position in the report of a crash, which then names the
/// function alone (wasmer's `lookup_frame_info` expects an empty table).
fn smaller(compiled: &[u8]) -> anyhow::Result<Vec<u8>> {
    let rest = compiled
        .strip_prefix(WASMER)
        .ok_or_else(|| anyhow!("not wasmer's format"))?;
    let (_, body) = rest.split_at(MetadataHeader::LEN);
    // It is read in place, from an address that is a multiple of 16: a buffer of its own.
    let body = body.to_vec();
    let archived = SerializableModule::archive_from_slice_checked(&body)?;
    let mut module = SerializableModule::deserialize_from_archive(archived)?;
    for function in module.compilation.function_frame_info.values_mut() {
        function.address_map.instructions = Vec::new();
    }
    let body = module.serialize()?;
    let header = MetadataHeader::new(body.len()).into_bytes();
    Ok([WASMER.as_slice(), &header, &body].concat())
}

#[cfg(test)]
mod tests {
    use wasmer::{imports, Instance, Store, Value};

    use super::*;

    /// 100 divided by the argument: 0 traps.
    const ZOME: &str = r#"(module (memory 1) (func (export "divide") (param i32) (result i32)
        (i32.div_s (i32.const 100) (local.get 0))))"#;

    fn zome() -> Vec<u8> {
        wasmer::wat2wasm(ZOME.as_bytes()).expect("a zome").to_vec()
    }

    fn here() -> String {
        Target::default().triple().to_string()
    }

    /// The settings above are Holochain's: a new version of it with others fails here.
    #[test]
    fn it_compiles_as_holochain_does() {
        let made = |engine: &Engine| {
            let module = Module::new(engine, zome()).expect("compiled");
            module.serialize().expect("serialized")
        };
        let device = holochain_wasmer_host::module::sys::make_cranelift_engine();
        assert!(made(&engine(None)) == made(&device));
    }

    #[test]
    fn the_smaller_code_loads_runs_and_still_says_why_it_stopped() {
        let code = on_this_computer(&zome(), &here()).expect("compiled");
        loads(&code).expect("loads");
        let device = ModuleBuilder::new(|| engine(None), make_runtime_engine);
        let module = device.from_serialized_module(code.into()).expect("loads");
        let mut store = Store::new(make_runtime_engine());
        let zome = Instance::new(&mut store, &module, &imports! {}).expect("an instance");
        let divide = zome.exports.get_function("divide").expect("divide");
        let mut by = |n| divide.call(&mut store, &[Value::I32(n)]);
        assert_eq!(by(4).expect("25")[0], Value::I32(25));
        let why = by(0).expect_err("by zero").to_string();
        assert!(why.contains("divide by zero"), "{why}");
    }

    /// The same check refuses a processor that lacks something the code uses.
    #[test]
    fn code_this_processor_cannot_run_is_refused() {
        let other = if here().starts_with("x86_64") {
            "aarch64-linux-android"
        } else {
            "x86_64-unknown-linux-gnu"
        };
        let code = for_target(&zome(), other).expect("compiled");
        let why = loads(&code).expect_err("refused").to_string();
        assert!(why.contains("CPU Features"), "{why}");
        assert!(on_this_computer(&zome(), other).is_err());
    }
}
