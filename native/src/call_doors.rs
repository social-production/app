//! A call between this phone and a device on its own hotspot (ADR 0200, `native/hotspot`): the call
//! screen asks for doors on the hotspot side for its sound, and closes them when the call is over.

use std::{
    net::SocketAddr,
    sync::{Mutex, PoisonError},
};

use hotspot::Doors;

/// The present call's: one for each of its sockets, and it makes new ones when it tries again.
static DOORS: Mutex<Vec<Doors>> = Mutex::new(Vec::new());
const MOST: usize = 6;

/// Doors for the call's socket at `call` (an address of this device), as "address:port".
#[tauri::command]
pub fn open_call_doors(call: SocketAddr) -> Vec<String> {
    // Only ever for a socket of this device's own: never a way to anywhere else.
    if call.ip().is_loopback() || std::net::UdpSocket::bind((call.ip(), 0)).is_err() {
        return Vec::new();
    }
    let doors = Doors::open(call);
    let addresses = doors.addresses().iter().map(ToString::to_string).collect();
    if !doors.addresses().is_empty() {
        let mut all = DOORS.lock().unwrap_or_else(PoisonError::into_inner);
        if all.len() == MOST {
            all.remove(0);
        }
        all.push(doors);
    }
    addresses
}

#[tauri::command]
pub fn close_call_doors() {
    DOORS.lock().unwrap_or_else(PoisonError::into_inner).clear();
}
