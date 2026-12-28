//! For the network lab (`tests/net`): `door <call address:port>` prints its doors and stays open.
fn main() {
    let call = std::env::args().nth(1).and_then(|a| a.parse().ok());
    let doors = hotspot::Doors::open(call.expect("the call's address:port"));
    for address in doors.addresses() {
        println!("{address}");
    }
    std::thread::sleep(std::time::Duration::from_mins(2));
}
