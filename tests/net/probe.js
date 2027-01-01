// In every page: records peer connections and signals, and can harm signals on the way out.
(() => {
  const L = (window.__lab = { peers: [], sent: [], got: [], rules: [] });
  const Real = window.RTCPeerConnection;
  window.RTCPeerConnection = class extends Real {
    constructor(c) {
      super(c);
      const r = {
        pc: this,
        servers: c?.iceServers?.length,
        local: [],
        remote: [],
        states: [],
        t0: Date.now(),
        order: [],
        times: [],
      };
      L.peers.push(r);
      this.lab = r;
      this.addEventListener("icecandidate", (e) => {
        if (!e.candidate) return;
        r.local.push(e.candidate.candidate);
        at(`mine ${e.candidate.type}`);
      });
      const at = (r.at = (what) => r.times.push([Date.now(), what]));
      const s = () =>
        r.states.push([
          Date.now() - r.t0,
          this.iceConnectionState,
          this.connectionState,
        ]);
      this.addEventListener("iceconnectionstatechange", s);
      this.addEventListener("connectionstatechange", s);
    }
    addIceCandidate(c) {
      if (/typ relay/.test(c?.candidate)) this.lab.at("their relay");
      this.lab.remote.push(c?.candidate);
      this.lab.order.push("cand");
      return super.addIceCandidate(c);
    }
    setLocalDescription(d) {
      this.lab.at(`my ${d?.type}`);
      return super.setLocalDescription(d);
    }
    setRemoteDescription(d) {
      this.lab.order.push(d.type);
      this.lab.at(`their ${d.type}`);
      return super.setRemoteDescription(d);
    }
  };
  if (window.__hotspot) {
    // The Android page doesn't know its hotspot address, and asks the app for doors there.
    const real = Object.getOwnPropertyDescriptor(
      Real.prototype,
      "onicecandidate",
    );
    Object.defineProperty(
      window.RTCPeerConnection.prototype,
      "onicecandidate",
      {
        set(f) {
          real.set.call(
            this,
            f &&
              ((e) => / 192\.168\.43\.1 /.test(e.candidate?.candidate) || f(e)),
          );
        },
      },
    );
    // holo/callDoors.ts reads the two in this order; to everything else this is a browser.
    const agent = navigator.userAgent;
    let asked = false;
    Object.defineProperty(navigator, "userAgent", {
      get() {
        asked = true;
        queueMicrotask(() => (asked = false));
        return `${agent} Android`;
      },
    });
    const invoke = async (command, args) =>
      command === "open_call_doors" ? window.labDoors(args.call) : undefined;
    Object.defineProperty(window, "__TAURI_INTERNALS__", {
      get: () => (asked ? { invoke } : undefined),
    });
  }
  const text = (d) =>
    new TextDecoder("latin1").decode(
      d instanceof ArrayBuffer
        ? d
        : new Uint8Array(d.buffer ?? d, d.byteOffset ?? 0, d.byteLength),
    );
  const typeIn = (d) =>
    typeof d === "string"
      ? null
      : (text(d).match(
          /"callId":"[^"]*","conversationId":"[^"]*","type":"(\w+)"/,
        )?.[1] ?? null);
  const send = WebSocket.prototype.send;
  WebSocket.prototype.send = function (d) {
    const type = typeIn(d);
    if (!type) return send.call(this, d);
    const nth = L.sent.filter((s) => s.type === type).length;
    const rec = { type, at: Date.now() };
    L.sent.push(rec);
    for (const r of L.rules) {
      if (r.type && r.type !== type) continue;
      if (r.first !== undefined && nth >= r.first) continue;
      if (r.p !== undefined && Math.random() > r.p) continue;
      rec.did = r.do;
      if (r.do === "lose") return;
      if (r.do === "late") {
        setTimeout(
          () => send.call(this, d),
          r.ms * (r.random ? Math.random() : 1),
        );
        return;
      }
      if (r.do === "twice") send.call(this, d);
    }
    send.call(this, d);
  };
  const add = WebSocket.prototype.addEventListener;
  WebSocket.prototype.addEventListener = function (n, f, ...o) {
    if (n === "message" && !this.__lab) {
      this.__lab = 1;
      add.call(this, "message", (e) => {
        if (e.data instanceof ArrayBuffer) {
          const t = typeIn(e.data);
          if (t) L.got.push({ type: t, at: Date.now() });
        }
      });
    }
    return add.call(this, n, f, ...o);
  };
  const p = Object.getOwnPropertyDescriptor(WebSocket.prototype, "onmessage");
  Object.defineProperty(WebSocket.prototype, "onmessage", {
    ...p,
    set(f) {
      this.addEventListener("message", () => {});
      p.set.call(this, f);
    },
  });
  window.__report = async () => {
    // The call's own; members' relays (ADR 0209) are tried out with peers that carry no sound.
    const r = L.peers.findLast((p) => p.order.length) ?? L.peers.at(-1);
    const count = (list) => {
      const o = {};
      for (const c of list) {
        const m = c?.match(/typ (\w+)/)?.[1];
        if (m) o[m] = (o[m] ?? 0) + 1;
      }
      return o;
    };
    const signals = (l) =>
      l.reduce(
        (o, s) => (
          (o[s.type + (s.did ? ":" + s.did : "")] =
            (o[s.type + (s.did ? ":" + s.did : "")] ?? 0) + 1),
          o
        ),
        {},
      );
    if (!r) return { none: true, sent: signals(L.sent), got: signals(L.got) };
    const out = {
      record: localStorage.getItem("sp.call.last-no-path"),
      peers: L.peers.length,
      local: count(r.local),
      remote: count(r.remote),
      order: r.order.join(" "),
      states: r.states,
      // When each step of finding a way came, by the clock.
      times: [
        ...r.times,
        ...r.states.map(([ms, ice]) => [r.t0 + ms, ice]),
      ].sort((a, b) => a[0] - b[0]),
      sent: signals(L.sent),
      got: signals(L.got),
      pairs: {},
      checks: { sent: 0, answered: 0, got: 0 },
    };
    if (r.pc.signalingState === "closed") return out;
    const stats = [...(await r.pc.getStats()).values()];
    for (const s of stats) {
      if (s.type === "candidate-pair") {
        out.pairs[s.state] = (out.pairs[s.state] ?? 0) + 1;
        out.checks.sent += s.requestsSent ?? 0;
        out.checks.answered += s.responsesReceived ?? 0;
        out.checks.got += s.requestsReceived ?? 0;
        if (s.nominated && s.state === "succeeded") {
          const k = (id) => stats.find((x) => x.id === id)?.candidateType;
          out.via = k(s.localCandidateId) + ">" + k(s.remoteCandidateId);
        }
      }
      if (s.type === "inbound-rtp") {
        out.energy = s.totalAudioEnergy ?? 0;
        out.packets = s.packetsReceived;
      }
    }
    return out;
  };
  window.__clear = (rules) => {
    L.peers.length = L.sent.length = L.got.length = 0;
    L.rules = rules ?? [];
  };
})();
