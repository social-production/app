//! The relay runs while members say yes, and no longer.

use std::sync::atomic::{AtomicU16, Ordering};
use std::sync::Mutex;

use holochain::prelude::{ExternIO, HoloHash};
use tokio::io::AsyncReadExt;
use tokio::net::TcpStream;

use super::*;

/// The directory: how this computer stands, and what it was heard to say.
struct Directory {
    standing: Mutex<Option<&'static str>>,
    heard: Mutex<Vec<Note>>,
}

#[derive(serde::Serialize, Debug)]
struct Row {
    agent: AgentPubKey,
    standing: String,
}

fn me() -> AgentPubKey {
    HoloHash::from_raw_36(vec![7; 36])
}
fn cell() -> CellId {
    CellId::new(HoloHash::from_raw_36(vec![1; 36]), me())
}

impl Calls for Directory {
    async fn call<I, O>(&self, _: &CellId, _: &str, func: &str, payload: I) -> anyhow::Result<O>
    where
        I: serde::Serialize + std::fmt::Debug + Send,
        O: serde::de::DeserializeOwned + std::fmt::Debug + Send,
    {
        let answer = if func == "list_relays" {
            let standing = *self.standing.lock().expect("standing");
            let standing = standing.ok_or_else(|| anyhow::anyhow!("offline"))?;
            let somebody_else = HoloHash::from_raw_36(vec![8; 36]);
            ExternIO::encode(vec![
                Row {
                    agent: somebody_else,
                    standing: "approved".into(),
                },
                Row {
                    agent: me(),
                    standing: standing.into(),
                },
            ])?
        } else {
            assert_eq!(func, "announce_relay");
            let text: String = ExternIO::encode(payload)?.decode()?;
            let mut heard = self.heard.lock().expect("heard");
            heard.push(serde_json::from_str(&text)?);
            ExternIO::encode(ActionHash::from_raw_36(vec![0; 36]))?
        };
        Ok(answer.decode()?)
    }
}

impl Directory {
    fn new(standing: &'static str) -> Self {
        Self {
            standing: Mutex::new(Some(standing)),
            heard: Mutex::default(),
        }
    }
    fn now(&self, standing: Option<&'static str>) {
        *self.standing.lock().expect("standing") = standing;
    }
    fn heard(&self) -> Vec<Note> {
        self.heard.lock().expect("heard").clone()
    }
}

/// A port of this test alone. One the system gives out (`:0`) may go to another test as soon as it
/// is let go here, and the relay then finds it taken; those are all above 32767.
fn free_port() -> u16 {
    static NEXT: AtomicU16 = AtomicU16::new(21_000);
    loop {
        let port = NEXT.fetch_add(1, Ordering::SeqCst);
        if std::net::TcpListener::bind(("0.0.0.0", port)).is_ok() {
            return port;
        }
    }
}

fn on(port: u16) -> Settings {
    Settings {
        enabled: true,
        port,
        public_url: "http://101.180.1.2:3478".into(),
        keys: Keys::new().expect("keys").to_text(),
    }
}

async fn look(host: &mut Host, at: &Directory, settings: &Settings) -> anyhow::Result<()> {
    host.look(at, &me(), &cell(), settings, false).await
}

#[tokio::test]
async fn it_stops_when_the_vote_is_lost_and_says_so() {
    let (port, network) = (free_port(), Directory::new("approved"));
    let settings = on(port);
    let mut host = Host::new();
    look(&mut host, &network, &settings).await.expect("looked");
    let mut phone = TcpStream::connect(("127.0.0.1", port)).await.expect("on");
    let said = network.heard();
    assert_eq!(said.len(), 1);
    assert!(said[0].calls && !said[0].wakes);
    assert_eq!(said[0].at, Some("101.180.1.2:3478".parse().expect("at")));
    assert_eq!(
        said[0].key,
        Keys::from_text(&settings.keys).map(|k| k.public())
    );

    // Short of support for a while, and an hour without an answer: it goes on, and says nothing new.
    network.now(Some("grace"));
    look(&mut host, &network, &settings).await.expect("looked");
    network.now(None);
    assert!(look(&mut host, &network, &settings).await.is_err());
    assert_eq!(network.heard().len(), 1);
    TcpStream::connect(("127.0.0.1", port))
        .await
        .expect("still on");

    network.now(Some("frozen"));
    look(&mut host, &network, &settings).await.expect("looked");
    let mut rest = Vec::new();
    let hung_up = phone.read_to_end(&mut rest);
    let ended = tokio::time::timeout(Duration::from_secs(5), hung_up)
        .await
        .expect("it hangs up");
    // A call the relay had not picked up yet is cut off instead of ended: over all the same.
    if let Err(e) = ended {
        assert_eq!(e.kind(), std::io::ErrorKind::ConnectionReset);
    }
    assert!(TcpStream::connect(("127.0.0.1", port)).await.is_err());
    assert_eq!(network.heard().last(), Some(&Note::default()));
    look(&mut host, &network, &settings).await.expect("looked");
    assert_eq!(network.heard().len(), 2, "said once");
}

#[tokio::test]
async fn without_a_yes_it_never_starts() {
    for standing in [Some("pending"), Some("frozen"), None] {
        let (port, network) = (free_port(), Directory::new("pending"));
        network.now(standing);
        let mut host = Host::new();
        let _ = look(&mut host, &network, &on(port)).await;
        assert!(TcpStream::connect(("127.0.0.1", port)).await.is_err());
        assert!(network.heard().is_empty());
    }
}

#[tokio::test]
async fn turned_off_it_stops_at_once() {
    let (port, network) = (free_port(), Directory::new("approved"));
    let mut settings = on(port);
    let mut host = Host::new();
    look(&mut host, &network, &settings).await.expect("looked");
    settings.enabled = false;
    network.now(None); // Nobody needs to be asked.
    look(&mut host, &network, &settings).await.expect("looked");
    assert!(host.quiet());
    assert_eq!(network.heard().last(), Some(&Note::default()));
}

#[tokio::test]
async fn only_an_address_on_the_internet_is_announced() {
    let fine = public_at("http://101.180.1.2:9000").await;
    assert_eq!(fine, Ok("101.180.1.2:9000".parse().expect("at")));
    for home in [
        "http://192.168.1.4:3478",
        "http://10.0.0.1:3478",
        "http://169.254.1.1:3478",
        "http://127.0.0.1:3478",
        "http://224.0.0.1:3478",
        "http://localhost:3478",
    ] {
        assert!(public_at(home).await.is_err(), "{home} should be refused");
    }
}
