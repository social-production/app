//! Calls for the Linux app, whose page has none (ADR 0212). A program of its own beside the app
//! (`native/src/call_engine.rs` starts it): Google's engine and Holochain bring the same encryption library in
//! two versions, which don't fit into one program.
//!
//! In, a JSON object a line: `{"n": 1, "id": 0, "ask": {"do": "open", …}}`. Out, as each is done:
//! `{"n": 1, "ok": …}` or `{"n": 1, "no": "why"}`. It ends, and every call with it, when its input does.
mod ask;
mod calls;
mod peer;

use std::sync::Arc;

use ask::Ask;
use calls::Calls;
use serde::Deserialize;
use serde_json::{json, Value};
use tokio::{
    io::{stdin, stdout, AsyncBufReadExt, AsyncWriteExt, BufReader},
    sync::mpsc,
};

#[derive(Deserialize)]
struct Line {
    n: u64,
    id: u32,
    ask: Value,
}

async fn answer(calls: &Calls, id: u32, ask: Value) -> Result<Value, String> {
    let ask: Ask = serde_json::from_value(ask).map_err(|e| e.to_string())?;
    calls.ask(id, ask).await
}

#[tokio::main]
async fn main() {
    let calls = Arc::new(Calls::default());
    let (say, mut said) = mpsc::unbounded_channel::<Value>();
    tokio::spawn(async move {
        let mut out = stdout();
        while let Some(line) = said.recv().await {
            let line = format!("{line}\n");
            if out.write_all(line.as_bytes()).await.is_err() || out.flush().await.is_err() {
                break;
            }
        }
    });
    let mut lines = BufReader::new(stdin()).lines();
    while let Ok(Some(line)) = lines.next_line().await {
        let Ok(Line { n, id, ask }) = serde_json::from_str(&line) else {
            eprintln!("call engine: a line that isn't a question");
            continue;
        };
        let (calls, say) = (calls.clone(), say.clone());
        tokio::spawn(async move {
            let _ = say.send(match answer(&calls, id, ask).await {
                Ok(ok) => json!({ "n": n, "ok": ok }),
                Err(no) => json!({ "n": n, "no": no }),
            });
        });
    }
    calls.clear();
    // Not waiting for what is still asked: the app is gone, or wants it gone.
    std::process::exit(0);
}
