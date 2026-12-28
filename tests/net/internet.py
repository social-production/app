#!/usr/bin/env python3
"""A small internet for two devices: each device namespace has one TUN; this process is its
router (NAT), the path between them, and the STUN servers. Commands on stdin, one JSON per line:
  {"a": <network>, "b": <network>, "lan": bool}  sets up fresh networks (and clears counters);
    "same": both are customers of one carrier address, "hairpin": the carrier passes on what one
    customer sends to that address
  {"stats": true}                                prints what passed and what was dropped
Networks: see NETS."""
import json, os, random, select, socket, struct, subprocess, sys, time, fcntl

CLONE_NEWNET = 0x40000000
STUN = {  # address: ports
    "192.0.2.1": {19302}, "192.0.2.2": {19302}, "192.0.2.3": {3478},
}
# map: ei = one outside port for everyone; dst = one per destination address+port; dport = one per
# destination port. alloc: keep / seq / rand. filter: none, addr, port. noise: other customers'
# ports taken from the same sequence each second.
NETS = {
    "open":     dict(nat=False, filter="none"),
    "openfw":   dict(nat=False, filter="port"),
    "home":     dict(nat=True, map="ei", alloc="keep", filter="port"),
    "mobile":   dict(nat=True, map="dst", alloc="seq", filter="port"),
    "mobile-dport": dict(nat=True, map="dport", alloc="seq", filter="port"),
    "mobile-busy": dict(nat=True, map="dst", alloc="seq", filter="port", noise=5),
    "mobile-crowd": dict(nat=True, map="dst", alloc="seq", filter="port", noise=50),
    "mobile-random": dict(nat=True, map="dst", alloc="rand", filter="port"),
}
DEV = {"a": dict(priv="10.120.4.9", pub="203.0.113.7"), "b": dict(priv="192.168.1.23", pub="198.51.100.4")}
IDLE = 30.0

def tun(ns):
    here = os.open("/proc/self/ns/net", os.O_RDONLY)
    there = os.open(f"/run/netns/{ns}", os.O_RDONLY)
    os.setns(there, CLONE_NEWNET)
    fd = os.open("/dev/net/tun", os.O_RDWR)
    fcntl.ioctl(fd, 0x400454CA, struct.pack("16sH22x", b"wan0", 0x0001 | 0x1000))
    os.setns(here, CLONE_NEWNET)
    os.close(here); os.close(there)
    return fd

def csum(b):
    if len(b) % 2: b += b"\0"
    s = sum(struct.unpack(f"!{len(b)//2}H", b))
    while s >> 16: s = (s & 0xFFFF) + (s >> 16)
    return ~s & 0xFFFF

def packet(src, sport, dst, dport, data):
    s, d = socket.inet_aton(src), socket.inet_aton(dst)
    n = 8 + len(data)
    head = struct.pack("!BBHHHBBH4s4s", 0x45, 0, 20 + n, 0, 0x4000, 60, 17, 0, s, d)
    head = head[:10] + struct.pack("!H", csum(head)) + head[12:]
    udp = struct.pack("!HHHH", sport, dport, n, 0)
    c = csum(s + d + struct.pack("!BBH", 0, 17, n) + udp + data) or 0xFFFF
    return head + udp[:6] + struct.pack("!H", c) + data

class Router:
    def __init__(self, name, kind, dev):
        self.kind, self.cfg, self.dev = kind, NETS[kind], dev
        self.next = random.randint(20000, 50000)
        self.out, self.back, self.seen = {}, {}, {}
        self.dropped_in = self.sent = self.received = 0
        self.t = time.time()
    def port(self, sport):
        a = self.cfg["alloc"]
        if a == "keep": return sport
        if a == "rand": return random.randint(1025, 65000)
        now, noise = time.time(), self.cfg.get("noise", 0)
        k = int((now - self.t) * noise)
        if k: self.next += k; self.t = now
        self.next += 1
        return self.next
    def outward(self, sport, dst, dport):
        """Returns the outside (address, port), opening the filter for the destination."""
        now = time.time()
        if self.cfg["nat"]:
            m = self.cfg["map"]
            key = (sport,) if m == "ei" else (sport, dport) if m == "dport" else (sport, dst, dport)
            ent = self.out.get(key)
            if not ent or now - ent[1] > IDLE:
                p = self.port(sport)
                ent = self.out[key] = [p, now]
                self.back[p] = sport
            ent[1] = now
            p = ent[0]
        else: p = sport; self.back[p] = sport
        self.seen[(p, dst, dport)] = self.seen[(p, dst)] = now
        self.sent += 1
        return outside(self.dev), p
    def inward(self, p, src, sport):
        """The inside port, or None when the filter drops it."""
        f = self.cfg["filter"]
        if not self.cfg["nat"] and f == "none": self.received += 1; return p
        key = (p, src, sport) if f == "port" else (p, src)
        ok = p in self.back and (f == "none" or time.time() - self.seen.get(key, 0) < IDLE)
        if not ok: self.dropped_in += 1; return None
        self.received += 1
        return self.back[p]

I = sys.argv[1] if len(sys.argv) > 1 else ""
# "hotspot": b has no network of its own but is a guest of a's hotspot (made by calls.mjs), so the
# phone's kernel sends b's packets out here as its own.
HOTSPOT = "hotspot" in sys.argv[2:]
DEVICES = "a" if HOTSPOT else "ab"
fds = {d: tun("dev" + d + I) for d in DEVICES}
routers, lan, same, hairpin = {}, False, False, False
pool = [0]

class Shared(Router):
    """Two customers of one carrier address: one sequence of ports."""
    next = property(lambda self: pool[0], lambda self, port: pool.__setitem__(0, port))

def outside(d): return DEV["a" if same else d]["pub"]

def sh(ns, *cmd): subprocess.run(["ip", "netns", "exec", ns, "ip", *cmd], check=True, stderr=subprocess.DEVNULL)

def setup(cmd):
    global lan, same, hairpin
    lan, same, hairpin = (cmd.get(k, False) for k in ("lan", "same", "hairpin"))
    for d in DEVICES:
        routers[d] = (Shared if same else Router)(d, cmd[d], d)
        inside = DEV[d]["pub"] if not NETS[cmd[d]]["nat"] else ("192.168.1.24" if lan and d == "a" else DEV[d]["priv"])
        routers[d].inside = inside
        ns = "dev" + d + I
        sh(ns, "addr", "flush", "dev", "wan0")
        sh(ns, "addr", "add", inside + "/32", "dev", "wan0")
        sh(ns, "link", "set", "wan0", "up", "mtu", "1400")
        sh(ns, "route", "replace", "default", "dev", "wan0")
        if HOTSPOT:
            # As on Android: what the page sends from the mobile address leaves over mobile only.
            sh(ns, "route", "replace", "default", "dev", "wan0", "table", "7")
            sh(ns, "rule", "flush", "table", "7")
            sh(ns, "rule", "add", "from", inside, "iif", "lo", "table", "7")

def stun(data, addr, port):
    if len(data) < 20 or data[:2] != b"\0\1": return None
    tid = data[4:20]
    x = struct.pack("!H", port ^ 0x2112) + bytes(a ^ b for a, b in zip(socket.inet_aton(addr), tid[:4]))
    body = struct.pack("!HHBB", 0x20, 8, 0, 1) + x
    return struct.pack("!HH", 0x0101, len(body)) + tid + body

NAMES = {"stun.l.google.com": "192.0.2.1", "stun1.l.google.com": "192.0.2.2", "stun.cloudflare.com": "192.0.2.3"}
def dns(q):
    n, i = [], 12
    while q[i]: n.append(q[i + 1:i + 1 + q[i]].decode()); i += 1 + q[i]
    kind, end = struct.unpack("!H", q[i + 1:i + 3])[0], i + 5
    ip = NAMES.get(".".join(n).lower()) if kind == 1 else None
    head = q[:2] + struct.pack("!HHHHH", 0x8180, 1, 1 if ip else 0, 0, 0) + q[12:end]
    return head + (struct.pack("!HHHIH", 0xC00C, 1, 1, 60, 4) + socket.inet_aton(ip) if ip else b"")

queue = []
def later(t, d, pkt): queue.append((time.time() + t, d, pkt))

def handle(d, pkt):
    if pkt[0] >> 4 != 4 or pkt[9] != 17: return
    h = (pkt[0] & 15) * 4
    dst = socket.inet_ntoa(pkt[16:20])
    sport, dport = struct.unpack("!HH", pkt[h:h + 4])
    data = pkt[h + 8:]
    me, o = routers[d], d if HOTSPOT else "b" if d == "a" else "a"
    if dport == 53: return later(.01, d, packet(dst, 53, me.inside, sport, dns(data)))
    if lan and dst == routers[o].inside:
        return later(.002, o, packet(me.inside, sport, dst, dport, data))
    # Private addresses still pass a carrier's NAT and take a port there; nobody answers.
    src, p = me.outward(sport, dst, dport)
    if dst in STUN:
        if dport in STUN[dst]:
            r = stun(data, src, p)
            q = me.inward(p, dst, dport)
            if r and q: later(.04, d, packet(dst, dport, me.inside, q, r))
        return
    if dst == outside(o) and not lan and (hairpin or not (same or HOTSPOT)):
        q = routers[o].inward(dport, src, p)
        if q: later(.04, o, packet(src, p, routers[o].inside, q, data))

setup({"a": "open", "b": "open"})
print("ready", flush=True)
buf = b""
while True:
    now = time.time()
    due = [x for x in queue if x[0] <= now]
    queue[:] = [x for x in queue if x[0] > now]
    for _, d, p in due:
        try: os.write(fds[d], p)
        except OSError: pass
    wait = max(0, min((x[0] for x in queue), default=now + 1) - now)
    for f in select.select([0, *fds.values()], [], [], wait)[0]:
        if f == 0:
            chunk = os.read(0, 65536)
            if not chunk: sys.exit()
            buf += chunk
            while b"\n" in buf:
                line, buf = buf.split(b"\n", 1)
                cmd = json.loads(line)
                if "a" in cmd: setup(cmd); print(json.dumps({"ok": 1}), flush=True)
                else: print(json.dumps({d: dict(net=r.kind, sent=r.sent, received=r.received, dropped=r.dropped_in) for d, r in routers.items()}), flush=True)
        else:
            d = "a" if f == fds["a"] else "b"
            try: handle(d, os.read(f, 65536))
            except OSError: pass
