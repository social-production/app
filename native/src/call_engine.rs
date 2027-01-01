//! Calls in the Linux app, whose page has none (ADR 0212): the program `call-engine` beside the app
//! (`services/call_engine`) does them, and the page asks it as it would ask a browser (ui:
//! `lib/holo/callEngine.ts`). It starts with the first call. Every other app's page brings its own.

#[cfg(target_os = "linux")]
mod engine {
    use std::{
        collections::HashMap,
        io::{BufRead, BufReader, Write},
        process::{Child, ChildStdin, Command, Stdio},
        sync::{Arc, Mutex, MutexGuard, PoisonError},
    };

    use futures::channel::oneshot;
    use serde_json::{json, Value};

    type Waiting = Arc<Mutex<HashMap<u64, oneshot::Sender<Value>>>>;

    struct Engine {
        program: Child,
        input: ChildStdin,
        waiting: Waiting,
        asked: u64,
    }

    static ENGINE: Mutex<Option<Engine>> = Mutex::new(None);

    fn lock<T>(what: &Mutex<T>) -> MutexGuard<'_, T> {
        what.lock().unwrap_or_else(PoisonError::into_inner)
    }

    impl Engine {
        fn start(mut command: Command) -> Result<Self, String> {
            let failed = |e: std::io::Error| format!("the call engine doesn't start: {e}");
            let mut program = command
                .stdin(Stdio::piped())
                .stdout(Stdio::piped())
                .spawn()
                .map_err(failed)?;
            let (Some(input), Some(output)) = (program.stdin.take(), program.stdout.take()) else {
                return Err("the call engine can't be asked".into());
            };
            let waiting = Waiting::default();
            let answers = waiting.clone();
            std::thread::spawn(move || {
                for line in BufReader::new(output).lines().map_while(Result::ok) {
                    let Ok(answer) = serde_json::from_str::<Value>(&line) else {
                        continue;
                    };
                    let asked = answer["n"].as_u64().unwrap_or(0);
                    if let Some(tell) = lock(&answers).remove(&asked) {
                        let _ = tell.send(answer);
                    }
                }
                // It is gone: whoever still waits hears so.
                lock(&answers).clear();
            });
            Ok(Self {
                program,
                input,
                waiting,
                asked: 0,
            })
        }

        fn ask(&mut self, id: u32, ask: &Value) -> Result<oneshot::Receiver<Value>, String> {
            self.asked += 1;
            let (tell, answer) = oneshot::channel();
            lock(&self.waiting).insert(self.asked, tell);
            let line = json!({ "n": self.asked, "id": id, "ask": ask });
            writeln!(self.input, "{line}").map_err(|e| e.to_string())?;
            Ok(answer)
        }

        fn stop(mut self) {
            let _ = self.program.kill();
            let _ = self.program.wait();
        }
    }

    /// Beside the app, also in the package people download.
    fn beside() -> Result<Command, String> {
        let app = std::env::current_exe().map_err(|e| e.to_string())?;
        Ok(Command::new(app.with_file_name("call-engine")))
    }

    pub async fn ask(id: u32, ask: Value) -> Result<Value, String> {
        let answer = {
            let mut engine = lock(&ENGINE);
            let gone = |e: &mut Engine| !matches!(e.program.try_wait(), Ok(None));
            if engine.as_mut().is_none_or(gone) {
                *engine = Some(Engine::start(beside()?)?);
            }
            engine.as_mut().ok_or("closed")?.ask(id, &ask)?
        };
        let mut answer = answer.await.map_err(|_| "the call engine stopped")?;
        match answer["no"].as_str() {
            Some(no) => Err(no.into()),
            None => Ok(answer["ok"].take()),
        }
    }

    pub fn clear() {
        if let Some(engine) = lock(&ENGINE).take() {
            engine.stop();
        }
    }

    #[cfg(test)]
    mod tests {
        use super::*;

        /// A stand-in that answers each question with the next of `answers`.
        fn engine(script: &str) -> Engine {
            let mut shell = Command::new("sh");
            shell.args(["-c", script]);
            Engine::start(shell).expect("sh")
        }

        #[tokio::test]
        async fn answers_find_their_question() {
            let mut e = engine(
                r#"read a; read b; echo '{"n":2,"ok":"b"}'; echo '{"n":1,"no":"a"}'; read c"#,
            );
            let first = e.ask(0, &json!({ "do": "open" })).expect("asked");
            let second = e.ask(1, &json!({ "do": "next" })).expect("asked");
            assert_eq!(second.await.expect("told")["ok"], "b");
            assert_eq!(first.await.expect("told")["no"], "a");
            e.stop();
        }

        #[tokio::test]
        async fn whoever_waits_hears_that_it_stopped() {
            let mut e = engine("read a; exit 1");
            let answer = e.ask(1, &json!({ "do": "next" })).expect("asked");
            assert!(answer.await.is_err());
            e.stop();
        }
    }
}

#[cfg(not(target_os = "linux"))]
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

/// The page begins again: no microphone stays open behind it. Nor when the app closes: the engine ends
/// with its input.
pub fn page_loads(_: &tauri::Webview, page: &tauri::webview::PageLoadPayload<'_>) {
    if matches!(page.event(), tauri::webview::PageLoadEvent::Started) {
        engine::clear();
    }
}
