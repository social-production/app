//! For the network lab (`tests/net`): `relay <address:port>` runs one, and writes a pass for each room
//! named on its standard input.
use std::{io::BufRead, sync::Arc, time::Duration};

#[tokio::main(flavor = "current_thread")]
async fn main() {
    let address = std::env::args().nth(1).unwrap_or("127.0.0.1:3478".into());
    let relay = Arc::new(call_relay::Relay::default());
    let passes = relay.passes.clone();
    std::thread::spawn(move || {
        for room in std::io::stdin().lock().lines().map_while(Result::ok) {
            if let Some(p) = passes.write(&room, Duration::from_mins(10)) {
                println!("{} {}", p.username, p.credential);
            }
        }
    });
    let listener = tokio::net::TcpListener::bind(address).await;
    call_relay::serve(relay, listener.expect("the address is free")).await;
}
