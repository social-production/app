//! The connections: one phone each, over TCP (Railway passes on nothing else).

use std::{net::SocketAddr, sync::Arc, time::Duration};

use tokio::{
    io::{AsyncReadExt, AsyncWriteExt},
    net::{tcp::OwnedReadHalf, TcpListener, TcpStream},
    sync::{mpsc, Semaphore},
    time::{sleep, timeout_at, Instant},
};

use crate::{
    pass::{Holder, Passes, REALM},
    stun::{attr, method, u16_at, Class, Message, HEADER},
    table::{inside, Table, INSIDE},
};

/// Phones at once; each call has two, some with a second network.
const MOST_PHONES: usize = 400;
/// A connection without a pass is closed after this long.
const TO_SHOW_A_PASS: Duration = Duration::from_secs(15);
/// An address lasts this long unless the phone asks for more, which browsers do.
const LASTS: Duration = Duration::from_mins(10);
/// Packets waiting for a slow phone, about a second of sound. The rest is dropped.
const WAITING: usize = 50;
/// The longest message a phone sends in a call is about 1,300 bytes.
const LONGEST: usize = 4096;
const UDP: u8 = 17;

#[derive(Default)]
pub struct Relay {
    pub passes: Passes,
    table: Table,
}

impl std::fmt::Debug for Relay {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        write!(f, "Relay({} phones)", self.table.count())
    }
}

/// Answer phones until the listener fails.
pub async fn serve(relay: Arc<Relay>, listener: TcpListener) {
    let places = Arc::new(Semaphore::new(MOST_PHONES));
    loop {
        let (stream, from) = match listener.accept().await {
            Ok(phone) => phone,
            Err(e) => {
                tracing::warn!(error = %e, "call relay: a phone could not connect");
                sleep(Duration::from_millis(200)).await;
                continue;
            }
        };
        let Ok(place) = places.clone().try_acquire_owned() else {
            continue;
        };
        let relay = relay.clone();
        tokio::spawn(async move {
            Phone::new(&relay, from).stay(stream).await;
            drop(place);
        });
    }
}

struct Phone<'a> {
    relay: &'a Relay,
    from: SocketAddr,
    nonce: String,
    port: Option<u16>,
    until: Instant,
}

impl<'a> Phone<'a> {
    fn new(relay: &'a Relay, from: SocketAddr) -> Self {
        Self {
            relay,
            from,
            nonce: format!("{:032x}", rand::random::<u128>()),
            port: None,
            until: Instant::now() + TO_SHOW_A_PASS,
        }
    }

    async fn stay(mut self, stream: TcpStream) {
        let _ = stream.set_nodelay(true);
        let (mut read, mut write) = stream.into_split();
        let (out, mut waiting) = mpsc::channel::<Vec<u8>>(WAITING);
        let writing = tokio::spawn(async move {
            while let Some(packet) = waiting.recv().await {
                if write.write_all(&packet).await.is_err() {
                    break;
                }
            }
        });
        while let Ok(Some(packet)) = timeout_at(self.until, next(&mut read)).await {
            if let Some(answer) = self.hear(&packet, &out) {
                if out.try_send(answer).is_err() {
                    break;
                }
            }
        }
        if let Some(port) = self.port {
            self.relay.table.remove(port);
        }
        writing.abort();
    }

    fn hear(&mut self, packet: &[u8], out: &mpsc::Sender<Vec<u8>>) -> Option<Vec<u8>> {
        if packet[0] & 0xC0 == 0x40 {
            let port = self.port?;
            let to = self.relay.table.by_channel(port, u16_at(packet, 0)?)?;
            let length = usize::from(u16_at(packet, 2)?);
            self.relay.table.pass(port, to, packet.get(4..4 + length)?);
            return None;
        }
        let message = Message::read(packet)?;
        match (message.class, message.method) {
            (Class::Indication, method::SEND) => {
                let to = message.peers().next().and_then(inside)?;
                let data = message.get(attr::DATA)?;
                self.relay.table.pass(self.port?, to, data);
                None
            }
            (Class::Request, method::BINDING) => Some(
                message
                    .answer(Class::Success)
                    .address(attr::MAPPED, self.from)
                    .done(),
            ),
            (Class::Request, _) => Some(self.asked(&message, out)),
            _ => None,
        }
    }

    /// A request that needs a pass.
    fn asked(&mut self, message: &Message<'_>, out: &mpsc::Sender<Vec<u8>>) -> Vec<u8> {
        let holder = message
            .text(attr::USERNAME)
            .and_then(|name| self.relay.passes.holder(name))
            .filter(|h| message.signed_with(&h.key))
            .filter(|_| message.text(attr::NONCE) == Some(&self.nonce));
        let Some(holder) = holder else {
            return message
                .refuse(401, "Unauthorized")
                .with(attr::REALM, REALM.as_bytes())
                .with(attr::NONCE, self.nonce.as_bytes())
                .done();
        };
        let answer = match message.method {
            method::ALLOCATE => self.allocate(message, &holder, out),
            method::REFRESH => self.refresh(message),
            method::PERMISSION => match (self.port, message.peers().all(|p| inside(p).is_some())) {
                (Some(port), true) => {
                    self.relay.table.permit(port);
                    message.answer(Class::Success)
                }
                (None, _) => message.refuse(437, "Allocation Mismatch"),
                // Every other address in the world: the relay goes nowhere.
                _ => message.refuse(403, "Forbidden"),
            },
            method::CHANNEL => self.channel(message),
            _ => message.refuse(400, "Bad Request"),
        };
        answer.signed(&holder.key)
    }

    fn allocate(
        &mut self,
        message: &Message<'_>,
        holder: &Holder,
        out: &mpsc::Sender<Vec<u8>>,
    ) -> crate::stun::Writer {
        if self.port.is_some() {
            return message.refuse(437, "Allocation Mismatch");
        }
        if message.get(attr::TRANSPORT).and_then(|t| t.first()) != Some(&UDP) {
            return message.refuse(442, "Unsupported Transport Protocol");
        }
        let Some(port) = self.relay.table.add(&holder.room, out.clone()) else {
            return message.refuse(486, "Allocation Quota Reached");
        };
        self.port = Some(port);
        self.until = Instant::now() + LASTS;
        message
            .answer(Class::Success)
            .address(attr::RELAYED, SocketAddr::from((INSIDE, port)))
            .address(attr::MAPPED, self.from)
            .with(attr::LIFETIME, &seconds(LASTS))
    }

    fn refresh(&mut self, message: &Message<'_>) -> crate::stun::Writer {
        let Some(port) = self.port else {
            return message.refuse(437, "Allocation Mismatch");
        };
        let lasts = if message.number(attr::LIFETIME) == Some(0) {
            self.relay.table.remove(port);
            self.port = None;
            Duration::ZERO
        } else {
            LASTS
        };
        // An address given back: a moment for the answer to leave, and that's it.
        self.until = Instant::now() + lasts.max(Duration::from_secs(2));
        message
            .answer(Class::Success)
            .with(attr::LIFETIME, &seconds(lasts))
    }

    fn channel(&self, message: &Message<'_>) -> crate::stun::Writer {
        let Some(port) = self.port else {
            return message.refuse(437, "Allocation Mismatch");
        };
        let Some(other) = message.peers().next().and_then(inside) else {
            return message.refuse(403, "Forbidden");
        };
        let number = message.get(attr::CHANNEL).and_then(|v| u16_at(v, 0));
        match number {
            Some(number @ 0x4000..=0x4FFF) if self.relay.table.bind(port, number, other) => {
                message.answer(Class::Success)
            }
            _ => message.refuse(400, "Bad Request"),
        }
    }
}

fn seconds(lasts: Duration) -> [u8; 4] {
    u32::try_from(lasts.as_secs()).unwrap_or(0).to_be_bytes()
}

/// The next message or channel packet; `None` at the end, or when it isn't one.
async fn next(read: &mut OwnedReadHalf) -> Option<Vec<u8>> {
    let mut packet = vec![0; 4];
    read.read_exact(&mut packet).await.ok()?;
    let length = usize::from(u16_at(&packet, 2)?);
    let whole = match packet[0] & 0xC0 {
        0x00 => HEADER + length,
        0x40 => 4 + length.next_multiple_of(4),
        _ => return None,
    };
    if whole > LONGEST {
        return None;
    }
    packet.resize(whole, 0);
    read.read_exact(&mut packet[4..]).await.ok()?;
    Some(packet)
}
