//! Can other people reach this computer? (ADR 0168.) Asked before it becomes a meeting point:
//! the app opens the port for a moment and answers one question there with a secret word; a
//! gateway outside asks it by the public address (`services/gateway/src/routes/reach.rs`) and
//! says whether the word came back. The computer can't tell this from inside.

#[cfg(desktop)]
use std::{
    io::{Read, Write},
    net::{Ipv4Addr, TcpListener, TcpStream},
    sync::atomic::{AtomicBool, Ordering},
    sync::Arc,
    time::Duration,
};

/// What the popup shows.
#[derive(Clone, Copy, Debug, PartialEq, Eq, serde::Serialize)]
#[serde(rename_all = "snake_case")]
pub enum Reach {
    /// Someone outside reached this computer.
    Yes,
    /// The port opened here, but nobody outside got through.
    No,
    /// Another program (or this app's own server) already uses the port.
    PortBusy,
    /// The gateway that tests from outside didn't answer, so nobody knows.
    NoTester,
}

/// Test `address` (`http(s)://host[:port]`), which should lead to `port` on this computer.
#[cfg(desktop)]
#[tauri::command]
pub async fn test_reach(gateway: String, port: u16, address: String) -> Result<Reach, String> {
    let address = crate::helping::public_origin(&address)?;
    tauri::async_runtime::spawn_blocking(move || run(&gateway, port, &address))
        .await
        .map_err(|e| e.to_string())
}

#[cfg(mobile)]
#[tauri::command]
pub fn test_reach(_gateway: String, _port: u16, _address: String) -> Result<Reach, String> {
    Err("Only the desktop app can be a meeting point.".into())
}

#[cfg(desktop)]
fn run(gateway: &str, port: u16, address: &str) -> Reach {
    let word = secret();
    let Ok(listener) = TcpListener::bind((Ipv4Addr::UNSPECIFIED, port)) else {
        return Reach::PortBusy;
    };
    let stop = Arc::new(AtomicBool::new(false));
    let answering = {
        let (stop, word) = (stop.clone(), word.clone());
        std::thread::spawn(move || answer(&listener, &word, &stop))
    };
    let reach = ask(gateway, address, &word);
    stop.store(true, Ordering::Relaxed);
    let _ = answering.join();
    reach
}

#[cfg(desktop)]
fn secret() -> String {
    use std::fmt::Write;
    let bytes: [u8; 16] = rand::random();
    bytes.iter().fold(String::new(), |mut s, b| {
        let _ = write!(s, "{b:02x}");
        s
    })
}

/// Answer every caller with the word until told to stop.
#[cfg(desktop)]
fn answer(listener: &TcpListener, word: &str, stop: &AtomicBool) {
    if listener.set_nonblocking(true).is_err() {
        return;
    }
    while !stop.load(Ordering::Relaxed) {
        match listener.accept() {
            Ok((stream, _)) => {
                let word = word.to_string();
                std::thread::spawn(move || reply(stream, &word));
            }
            Err(_) => std::thread::sleep(Duration::from_millis(50)),
        }
    }
}

#[cfg(desktop)]
fn reply(mut stream: TcpStream, word: &str) {
    let wait = Some(Duration::from_secs(3));
    let ready = stream
        .set_nonblocking(false)
        .and_then(|()| stream.set_read_timeout(wait))
        .and_then(|()| stream.set_write_timeout(wait));
    if ready.is_err() {
        return;
    }
    let mut request = [0_u8; 1024];
    let _ = stream.read(&mut request);
    let answer = format!(
        "HTTP/1.1 200 OK\r\ncontent-type: text/plain\r\ncontent-length: {}\r\nconnection: close\r\n\r\n{word}",
        word.len()
    );
    let _ = stream.write_all(answer.as_bytes());
}

/// Ask the gateway to try the address and compare the word.
#[cfg(desktop)]
fn ask(gateway: &str, address: &str, word: &str) -> Reach {
    let body = serde_json::json!({ "address": address, "word": word }).to_string();
    let answer = reqwest::blocking::Client::builder()
        .timeout(Duration::from_secs(20))
        .build()
        .and_then(|client| {
            client
                .post(format!("{}/reach", gateway.trim_end_matches('/')))
                .header("content-type", "application/json")
                .body(body)
                .send()
        })
        .and_then(reqwest::blocking::Response::error_for_status)
        .and_then(reqwest::blocking::Response::text);
    match answer.map(|text| serde_json::from_str::<serde_json::Value>(&text)) {
        Ok(Ok(json)) => match json.get("reached").and_then(serde_json::Value::as_bool) {
            Some(true) => Reach::Yes,
            Some(false) => Reach::No,
            None => Reach::NoTester,
        },
        Ok(Err(e)) => {
            log::warn!("reach test: {e}");
            Reach::NoTester
        }
        Err(e) => {
            log::warn!("reach test: {e}");
            Reach::NoTester
        }
    }
}

#[cfg(all(test, desktop))]
mod tests {
    use super::*;

    /// A stand-in gateway that fetches the address itself and compares, as the real one does.
    fn gateway(says: impl Fn(&str, &str) -> String + Send + 'static) -> String {
        let listener = TcpListener::bind("127.0.0.1:0").expect("a free port");
        let url = format!("http://{}", listener.local_addr().expect("bound"));
        std::thread::spawn(move || {
            let (mut stream, _) = listener.accept().expect("asked");
            let mut request = Vec::new();
            let mut chunk = [0_u8; 1024];
            while !request.ends_with(b"}") {
                let n = stream.read(&mut chunk).expect("request");
                request.extend_from_slice(&chunk[..n]);
            }
            let text = String::from_utf8(request).expect("text");
            let body = text.split("\r\n\r\n").nth(1).expect("body");
            let json: serde_json::Value = serde_json::from_str(body).expect("json");
            let field = |k: &str| json[k].as_str().expect("field").to_string();
            let answer = says(&field("address"), &field("word"));
            let reply = format!(
                "HTTP/1.1 200 OK\r\ncontent-length: {}\r\nconnection: close\r\n\r\n{answer}",
                answer.len()
            );
            stream.write_all(reply.as_bytes()).expect("answered");
        });
        url
    }

    #[test]
    fn the_word_comes_back_through_the_port() {
        let free = TcpListener::bind("127.0.0.1:0").expect("a free port");
        let port = free.local_addr().expect("bound").port();
        drop(free);
        let url = gateway(|address, word| {
            let client = reqwest::blocking::Client::builder().no_proxy().build();
            let got = client.expect("client").get(address).send().expect("open");
            format!("{{\"reached\":{}}}", got.text().expect("text") == word)
        });
        let address = format!("http://127.0.0.1:{port}");
        assert_eq!(run(&url, port, &address), Reach::Yes);
    }

    #[test]
    fn a_refused_test_and_a_busy_port_say_so() {
        let busy = TcpListener::bind("0.0.0.0:0").expect("a free port");
        let port = busy.local_addr().expect("bound").port();
        let address = "http://203.0.113.5:8787";
        assert_eq!(run("http://127.0.0.1:1", port, address), Reach::PortBusy);
        drop(busy);
        assert_eq!(run("http://127.0.0.1:1", port, address), Reach::NoTester);
        let url = gateway(|_, _| "{\"reached\":false}".into());
        assert_eq!(run(&url, port, address), Reach::No);
    }
}
