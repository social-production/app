//! Answers one call as the page would, for `call.mjs`: an offer and candidates come in on stdin, one
//! JSON object a line; the answer, candidates and states go out on stdout.
use std::sync::Arc;

use call_engine::{Ask, Calls};
use serde_json::{json, Value};
use tokio::io::{stdin, AsyncBufReadExt, BufReader};

#[tokio::main]
async fn main() {
    let calls = Arc::new(Calls::default());
    let ask = |id: u32, what: Value| {
        let calls = calls.clone();
        async move {
            let ask: Ask = serde_json::from_value(what).expect("an ask");
            calls.ask(id, ask).await
        }
    };
    let opened = ask(
        0,
        json!({ "do": "open", "servers": [], "relayOnly": false }),
    )
    .await;
    let id = u32::try_from(opened.expect("open").as_u64().expect("a number")).expect("small");
    ask(id, json!({ "do": "microphone" })).await.expect("sound");
    let (told, listening) = (calls.clone(), id);
    tokio::spawn(async move {
        while let Ok(event) = told.ask(listening, Ask::Next).await {
            match event {
                Value::Null => break,
                e if e["candidate"].is_object() => println!("{}", e["candidate"]),
                e => println!("{e}"),
            }
        }
    });
    let mut lines = BufReader::new(stdin()).lines();
    while let Ok(Some(line)) = lines.next_line().await {
        let mut told: Value = serde_json::from_str(&line).expect("JSON");
        if let Some(sdp) = told["offer"].as_str() {
            let remote = json!({ "do": "remote", "kind": "offer", "sdp": sdp });
            ask(id, remote).await.expect("their offer");
            let sdp = ask(id, json!({ "do": "answer" })).await.expect("an answer");
            let local = json!({ "do": "local", "kind": "answer", "sdp": sdp });
            ask(id, local).await.expect("our answer");
            println!("{}", json!({ "answer": sdp }));
        } else if told["candidate"].is_string() {
            told["do"] = json!("candidate");
            let _ = ask(id, told).await;
        }
    }
    println!(
        "{}",
        ask(id, json!({ "do": "pairs" })).await.expect("pairs")
    );
    ask(id, json!({ "do": "close" })).await.expect("closed");
}
