//! Calls in the Linux app, whose page has none (ADR 0212): `services/call_engine` does them, and the
//! page asks it as it would ask a browser (ui: `lib/holo/callEngine.ts`). Every other app's page brings its
//! own. A build without the feature `calls` refuses.

#[cfg(all(target_os = "linux", feature = "calls"))]
mod engine {
    use call_engine::{Ask, Calls};
    use serde_json::Value;

    /// The page's connections.
    static CALLS: std::sync::LazyLock<Calls> = std::sync::LazyLock::new(Calls::default);

    pub async fn ask(id: u32, ask: Value) -> Result<Value, String> {
        let ask: Ask = serde_json::from_value(ask).map_err(|e| e.to_string())?;
        CALLS.ask(id, ask).await
    }

    pub fn clear() {
        CALLS.clear();
    }
}

#[cfg(not(all(target_os = "linux", feature = "calls")))]
mod engine {
    use serde_json::Value;

    #[allow(clippy::unused_async)] // The same as the other.
    pub async fn ask(_: u32, _: Value) -> Result<Value, String> {
        Err("This app has no calls of its own.".into())
    }

    pub const fn clear() {}
}

/// Do what the page asks of its connection `id`.
#[tauri::command]
pub async fn call_engine(id: u32, ask: serde_json::Value) -> Result<serde_json::Value, String> {
    engine::ask(id, ask).await
}

/// The page begins again, or the app closes: no microphone stays open behind it.
pub fn hang_up() {
    engine::clear();
}
