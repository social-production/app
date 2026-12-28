//! Who is here: the address each phone was given, and how one packet gets to the other phone.

use std::{
    collections::HashMap,
    net::{IpAddr, Ipv4Addr, SocketAddr},
    sync::{Mutex, MutexGuard, PoisonError},
    time::Instant,
};

use tokio::sync::mpsc::Sender;

use crate::stun::{attr, method, Class, Writer};

/// The address phones are given: one that is nobody's (RFC 5737), because it only exists in here.
pub const INSIDE: Ipv4Addr = Ipv4Addr::new(192, 0, 2, 1);
/// Two phones with a few networks each.
const MOST_IN_ROOM: usize = 8;
/// What a phone may send: a call needs about 8 kB a second with everything around it.
const BYTES_PER_SECOND: f64 = 24_000.0;
const BURST: f64 = 64_000.0;

struct Phone {
    room: String,
    out: Sender<Vec<u8>>,
    /// It said it will take packets from inside (RFC 8656 §9).
    takes: bool,
    /// The short numbers it uses for others, both ways.
    channels: HashMap<u16, u16>,
    numbers: HashMap<u16, u16>,
    allowance: f64,
    since: Instant,
}

#[derive(Default)]
pub struct Table(Mutex<HashMap<u16, Phone>>);

/// The port of a relay address, if it is one.
pub fn inside(peer: SocketAddr) -> Option<u16> {
    (peer.ip() == IpAddr::V4(INSIDE)).then_some(peer.port())
}

impl Table {
    fn lock(&self) -> MutexGuard<'_, HashMap<u16, Phone>> {
        self.0.lock().unwrap_or_else(PoisonError::into_inner)
    }

    /// Give a phone an address in its call's room; `None` when that is full.
    pub fn add(&self, room: &str, out: Sender<Vec<u8>>) -> Option<u16> {
        let mut phones = self.lock();
        if phones.values().filter(|p| p.room == room).count() >= MOST_IN_ROOM {
            return None;
        }
        let port = (0..64)
            .map(|_| rand::random::<u16>() | 0x8000)
            .find(|port| !phones.contains_key(port))?;
        phones.insert(
            port,
            Phone {
                room: room.to_string(),
                out,
                takes: false,
                channels: HashMap::new(),
                numbers: HashMap::new(),
                allowance: BURST,
                since: Instant::now(),
            },
        );
        Some(port)
    }

    pub fn remove(&self, port: u16) {
        self.lock().remove(&port);
    }

    pub fn count(&self) -> usize {
        self.lock().len()
    }

    pub fn permit(&self, port: u16) {
        if let Some(phone) = self.lock().get_mut(&port) {
            phone.takes = true;
        }
    }

    /// `number` stands for `other` from now on; false if either already means something else.
    pub fn bind(&self, port: u16, number: u16, other: u16) -> bool {
        let mut phones = self.lock();
        let Some(phone) = phones.get_mut(&port) else {
            return false;
        };
        let free = phone.channels.get(&number).is_none_or(|o| *o == other)
            && phone.numbers.get(&other).is_none_or(|n| *n == number);
        if free {
            phone.channels.insert(number, other);
            phone.numbers.insert(other, number);
            phone.takes = true;
        }
        free
    }

    pub fn by_channel(&self, port: u16, number: u16) -> Option<u16> {
        self.lock().get(&port)?.channels.get(&number).copied()
    }

    /// Pass `data` on: only to a phone in the same room that takes it, and only as much as a call
    /// needs. A phone that can't keep up loses packets, because late sound is worse than none.
    pub fn pass(&self, from: u16, to: u16, data: &[u8]) {
        let mut phones = self.lock();
        let Some(sender) = phones.get_mut(&from) else {
            return;
        };
        let now = Instant::now();
        let earned = now.duration_since(sender.since).as_secs_f64() * BYTES_PER_SECOND;
        sender.allowance = (sender.allowance + earned).min(BURST);
        sender.since = now;
        let size = f64::from(u32::try_from(data.len()).unwrap_or(u32::MAX));
        if size > sender.allowance {
            return;
        }
        sender.allowance -= size;
        let room = sender.room.clone();
        let Some(other) = phones.get(&to) else {
            return;
        };
        if other.room != room || !other.takes {
            return;
        }
        let packet = match other.numbers.get(&from) {
            Some(number) => channel_data(*number, data),
            None => Writer::new(method::DATA, Class::Indication)
                .address(attr::PEER, SocketAddr::from((INSIDE, from)))
                .with(attr::DATA, data)
                .done(),
        };
        let _ = other.out.try_send(packet);
    }
}

fn channel_data(number: u16, data: &[u8]) -> Vec<u8> {
    let length = u16::try_from(data.len()).unwrap_or(0);
    let mut packet = Vec::with_capacity(data.len() + 7);
    packet.extend(number.to_be_bytes());
    packet.extend(length.to_be_bytes());
    packet.extend(data);
    // Over TCP it is filled up to four (RFC 8656 §12.5).
    packet.resize(packet.len().next_multiple_of(4), 0);
    packet
}

#[cfg(test)]
#[allow(clippy::unwrap_used)]
mod tests {
    use super::*;
    use tokio::sync::mpsc::{channel, Receiver};

    fn phone(table: &Table, room: &str) -> (u16, Receiver<Vec<u8>>) {
        let (out, heard) = channel(4);
        (table.add(room, out).unwrap(), heard)
    }

    #[test]
    fn a_packet_reaches_the_other_phone_of_the_call_and_nobody_else() {
        let table = Table::default();
        let (ann, _a) = phone(&table, "one");
        let (bob, mut b) = phone(&table, "one");
        let (eve, mut e) = phone(&table, "two");
        for port in [bob, eve] {
            table.permit(port);
        }
        table.pass(ann, eve, b"x");
        table.pass(eve, bob, b"x");
        assert!(e.try_recv().is_err() && b.try_recv().is_err());
        assert!(table.bind(bob, 0x4000, ann));
        table.pass(ann, bob, b"hello");
        assert_eq!(b.try_recv().unwrap(), b"\x40\x00\x00\x05hello\0\0\0");
        table.remove(bob);
        table.pass(ann, bob, b"x");
        assert!(b.try_recv().is_err());
    }

    #[test]
    fn a_phone_gets_nothing_it_did_not_agree_to() {
        let table = Table::default();
        let (ann, _a) = phone(&table, "one");
        let (bob, mut b) = phone(&table, "one");
        table.pass(ann, bob, b"x");
        assert!(b.try_recv().is_err());
    }

    #[test]
    fn a_flood_is_cut_off_and_a_room_has_an_end() {
        let table = Table::default();
        let (out, mut heard) = channel(10_000);
        let bob = table.add("one", out).unwrap();
        table.permit(bob);
        let (ann, _a) = phone(&table, "one");
        for _ in 0..1000 {
            table.pass(ann, bob, &[0; 1000]);
        }
        let through = std::iter::from_fn(|| heard.try_recv().ok()).count();
        assert!((60..90).contains(&through), "{through} of 1000");
        let mut held = Vec::new();
        for _ in 2..MOST_IN_ROOM {
            held.push(phone(&table, "one"));
        }
        assert!(table.add("one", channel(1).0).is_none());
    }

    #[test]
    fn a_number_means_one_phone() {
        let table = Table::default();
        let (ann, _a) = phone(&table, "one");
        assert!(table.bind(ann, 0x4000, 40000));
        assert!(table.bind(ann, 0x4000, 40000));
        assert!(!table.bind(ann, 0x4000, 40001));
        assert!(!table.bind(ann, 0x4001, 40000));
        assert_eq!(table.by_channel(ann, 0x4000), Some(40000));
    }
}
