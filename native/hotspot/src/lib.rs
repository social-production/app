//! A call between a phone and a device on that phone's own hotspot (ADR 0200).
//!
//! Android ties the page's sound to the mobile network. What the guest sends does reach the phone,
//! but the phone's replies leave over mobile data and are lost. So for as long as a call lasts the app
//! listens on the phone's address on the hotspot, and passes packets to and from the call's own
//! socket inside the phone. Nothing goes through another computer. The call checks and encrypts
//! every packet itself, as for any address it offers.

use std::{
    collections::HashMap,
    io,
    net::{IpAddr, Ipv4Addr, SocketAddr, UdpSocket},
    sync::{
        atomic::{AtomicBool, Ordering},
        Arc, Mutex, PoisonError,
    },
    thread,
    time::Duration,
};

#[cfg(any(target_os = "android", target_os = "linux"))]
use nix::{ifaddrs::getifaddrs, net::if_::InterfaceFlags};

/// A phone shares over one or two of these at once (Wi-Fi, USB).
const MOST_DOORS: usize = 4;
/// Devices on the hotspot that may knock during one call.
const MOST_GUESTS: usize = 8;
/// How soon a closed door's threads notice.
const LOOK: Duration = Duration::from_millis(300);
const PACKET: usize = 2048;

/// The doors of one call; dropping it closes them.
#[derive(Debug)]
pub struct Doors {
    open: Arc<AtomicBool>,
    addresses: Vec<SocketAddr>,
}

impl Doors {
    /// Listen on every private network this device is on besides the call's own, for the call's socket
    /// at `call`.
    #[must_use]
    pub fn open(call: SocketAddr) -> Self {
        Self::on(&other_networks(call.ip()), call)
    }

    /// Listen on these addresses of this device.
    #[must_use]
    pub fn on(networks: &[Ipv4Addr], call: SocketAddr) -> Self {
        let open = Arc::new(AtomicBool::new(true));
        let addresses = networks
            .iter()
            .take(MOST_DOORS)
            .filter_map(|ip| listen(*ip, call, &open).ok())
            .collect();
        Self { open, addresses }
    }

    /// Where the doors are, to offer to the other side.
    #[must_use]
    pub fn addresses(&self) -> &[SocketAddr] {
        &self.addresses
    }
}

impl Drop for Doors {
    fn drop(&mut self) {
        self.open.store(false, Ordering::Relaxed);
    }
}

/// This device's private IPv4 addresses on networks with neighbours: not the mobile network or a
/// VPN (those have none), and not the one the call already uses.
#[cfg(any(target_os = "android", target_os = "linux"))]
fn other_networks(call: IpAddr) -> Vec<Ipv4Addr> {
    let Ok(all) = getifaddrs() else {
        return Vec::new();
    };
    let shared = InterfaceFlags::IFF_UP | InterfaceFlags::IFF_BROADCAST;
    all.filter(|i| i.flags.contains(shared) && !i.flags.contains(InterfaceFlags::IFF_LOOPBACK))
        .filter_map(|i| Some(i.address?.as_sockaddr_in()?.ip()))
        .filter(|ip| ip.is_private() && IpAddr::V4(*ip) != call)
        .collect()
}

/// Elsewhere the page's own sound already reaches every network of the device.
#[cfg(not(any(target_os = "android", target_os = "linux")))]
fn other_networks(_call: IpAddr) -> Vec<Ipv4Addr> {
    Vec::new()
}

type Guests = Arc<Mutex<HashMap<SocketAddr, UdpSocket>>>;

fn listen(ip: Ipv4Addr, call: SocketAddr, open: &Arc<AtomicBool>) -> io::Result<SocketAddr> {
    let door = UdpSocket::bind((ip, 0))?;
    door.set_read_timeout(Some(LOOK))?;
    let address = door.local_addr()?;
    let open = open.clone();
    thread::spawn(move || {
        let guests = Guests::default();
        let mut packet = [0; PACKET];
        while open.load(Ordering::Relaxed) {
            let Ok((len, guest)) = door.recv_from(&mut packet) else {
                continue;
            };
            if let Ok(inside) = inside_for(guest, &guests, &door, call, &open) {
                let _ = inside.send(&packet[..len]);
            }
        }
    });
    Ok(address)
}

/// The socket that stands for this guest inside the phone, so that the call can tell guests apart.
fn inside_for(
    guest: SocketAddr,
    guests: &Guests,
    door: &UdpSocket,
    call: SocketAddr,
    open: &Arc<AtomicBool>,
) -> io::Result<UdpSocket> {
    let mut known = guests.lock().unwrap_or_else(PoisonError::into_inner);
    if let Some(inside) = known.get(&guest) {
        return inside.try_clone();
    }
    if known.len() >= MOST_GUESTS {
        return Err(io::ErrorKind::QuotaExceeded.into());
    }
    let inside = UdpSocket::bind((Ipv4Addr::UNSPECIFIED, 0))?;
    inside.connect(call)?;
    inside.set_read_timeout(Some(LOOK))?;
    let (back, door, open) = (inside.try_clone()?, door.try_clone()?, open.clone());
    thread::spawn(move || {
        let mut packet = [0; PACKET];
        while open.load(Ordering::Relaxed) {
            if let Ok(len) = back.recv(&mut packet) {
                let _ = door.send_to(&packet[..len], guest);
            }
        }
    });
    known.insert(guest, inside.try_clone()?);
    Ok(inside)
}

#[cfg(test)]
#[allow(clippy::unwrap_used)]
mod tests {
    use super::*;

    const HERE: Ipv4Addr = Ipv4Addr::LOCALHOST;

    fn socket() -> UdpSocket {
        let socket = UdpSocket::bind((HERE, 0)).unwrap();
        socket
            .set_read_timeout(Some(Duration::from_secs(2)))
            .unwrap();
        socket
    }

    fn heard(socket: &UdpSocket) -> (Vec<u8>, SocketAddr) {
        let mut packet = [0; 64];
        let (len, from) = socket.recv_from(&mut packet).unwrap();
        (packet[..len].to_vec(), from)
    }

    #[test]
    fn two_guests_and_the_call_hear_each_other_through_the_door() {
        let (call, ann, bob) = (socket(), socket(), socket());
        let doors = Doors::on(&[HERE], call.local_addr().unwrap());
        let door = doors.addresses()[0];
        ann.send_to(b"ann", door).unwrap();
        let (said, ann_inside) = heard(&call);
        assert_eq!(said, b"ann");
        bob.send_to(b"bob", door).unwrap();
        let (said, bob_inside) = heard(&call);
        assert_eq!(said, b"bob");
        assert_ne!(ann_inside, bob_inside);
        call.send_to(b"to ann", ann_inside).unwrap();
        assert_eq!(heard(&ann), (b"to ann".to_vec(), door));
        call.send_to(b"to bob", bob_inside).unwrap();
        assert_eq!(heard(&bob), (b"to bob".to_vec(), door));
    }

    #[test]
    fn a_closed_door_passes_nothing() {
        let (call, guest) = (socket(), socket());
        let doors = Doors::on(&[HERE], call.local_addr().unwrap());
        let door = doors.addresses()[0];
        drop(doors);
        thread::sleep(LOOK * 3);
        let _ = guest.send_to(b"late", door);
        call.set_read_timeout(Some(LOOK)).unwrap();
        assert!(call.recv_from(&mut [0; 64]).is_err());
    }

    #[test]
    fn the_calls_own_network_and_this_device_itself_get_no_door() {
        let all = other_networks(IpAddr::V4(HERE));
        assert!(!all.contains(&HERE));
        for ip in all {
            assert!(!other_networks(IpAddr::V4(ip)).contains(&ip));
        }
    }
}
