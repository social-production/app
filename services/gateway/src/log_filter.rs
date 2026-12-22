//! Keeps the database key out of the logs. sqlx prints the whole text of a slow statement, and
//! opening an encrypted database runs `PRAGMA key = "x'…'"`, so a slow disk put the key in
//! Railway's logs (found 22 Dec 2026). Those lines are dropped whatever `RUST_LOG` says.

use std::fmt::{Debug, Write as _};
use tracing::field::{Field, Visit};
use tracing::{Event, Metadata, Subscriber};
use tracing_subscriber::layer::{Context, Filter};

/// Drops every event that carries a database key or salt pragma.
#[derive(Clone, Copy, Debug, Default)]
pub struct NoDatabaseKeys;

impl<S: Subscriber> Filter<S> for NoDatabaseKeys {
    fn enabled(&self, _: &Metadata<'_>, _: &Context<'_, S>) -> bool {
        true
    }

    fn event_enabled(&self, event: &Event<'_>, _: &Context<'_, S>) -> bool {
        let mut text = Text::default();
        event.record(&mut text);
        !carries_key(&text.0)
    }
}

/// Holochain sets the key and its salt with these pragmas (`holochain_data::key`).
fn carries_key(text: &str) -> bool {
    let text = text.to_ascii_lowercase();
    text.contains("pragma key") || text.contains("cipher_salt")
}

/// Every field of an event, as text.
#[derive(Default)]
struct Text(String);

impl Visit for Text {
    fn record_str(&mut self, _: &Field, value: &str) {
        self.0.push_str(value);
        self.0.push('\n');
    }

    fn record_debug(&mut self, _: &Field, value: &dyn Debug) {
        let _ = writeln!(self.0, "{value:?}");
    }
}

#[cfg(test)]
#[allow(clippy::unwrap_used)]
mod tests {
    use super::NoDatabaseKeys;
    use sqlx::sqlite::SqliteConnectOptions;
    use sqlx::{ConnectOptions, Connection};
    use std::io::Write;
    use std::sync::{Arc, Mutex};
    use std::time::Duration;
    use tracing_subscriber::layer::{Layer, SubscriberExt};

    #[derive(Clone, Default)]
    struct Out(Arc<Mutex<Vec<u8>>>);

    impl Write for Out {
        fn write(&mut self, bytes: &[u8]) -> std::io::Result<usize> {
            self.0.lock().unwrap().extend_from_slice(bytes);
            Ok(bytes.len())
        }
        fn flush(&mut self) -> std::io::Result<()> {
            Ok(())
        }
    }

    impl Out {
        fn text(&self) -> String {
            String::from_utf8(self.0.lock().unwrap().clone()).unwrap()
        }
    }

    /// Opens a database the way Holochain does, with every statement counted as slow. sqlx logs
    /// from its own thread, so the subscriber has to be the whole process's.
    #[tokio::test]
    async fn slow_statements_are_logged_without_the_key() {
        let (all, kept) = (Out::default(), Out::default());
        let (to_all, to_kept) = (all.clone(), kept.clone());
        let lines = tracing_subscriber::fmt::layer().with_ansi(false);
        let filtered = tracing_subscriber::fmt::layer().with_ansi(false);
        tracing::subscriber::set_global_default(
            tracing_subscriber::registry()
                .with(lines.with_writer(move || to_all.clone()))
                .with(
                    filtered
                        .with_writer(move || to_kept.clone())
                        .with_filter(NoDatabaseKeys),
                ),
        )
        .unwrap();

        let options = SqliteConnectOptions::new()
            .in_memory(true)
            .pragma("key", "\"x'c0ffee'\"")
            .pragma("cipher_salt", "\"x'5a17'\"")
            .log_slow_statements(log::LevelFilter::Warn, Duration::ZERO);
        let mut db = options.connect().await.unwrap();
        sqlx::query("SELECT 42").execute(&mut db).await.unwrap();
        db.close().await.unwrap();

        // sqlx does print the key, so this test can fail.
        assert!(all.text().contains("c0ffee"), "{}", all.text());
        let kept = kept.text();
        assert!(!kept.contains("c0ffee") && !kept.contains("5a17"), "{kept}");
        assert!(kept.contains("SELECT 42"), "{kept}");
    }
}
