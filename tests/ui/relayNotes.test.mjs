// Which relays a call may go through (ADR 0209): only members' approved ones, and only at an address
// on the open internet; and the pass a phone writes for one.
import assert from "node:assert/strict";
import { test } from "node:test";

import { fake } from "./load.mjs";

fake("#lib/holo/connection.ts", "export const callZome = async () => [];");
fake("#lib/holo/nodes.ts", "export const allGateways = () => [];");

const { callRelays, publicAddress, readNote } = await import(
  "../../ui/src/lib/domain/relayNotes.ts"
);

const key = "A".repeat(43) + "=";
const note = (more) =>
  JSON.stringify({ wakes: false, calls: true, at: "101.180.1.2:3478", key, ...more });
const relay = (agent, standing, founding = false) => ({ agent, standing, founding });

test("a note counts only when members approved whoever wrote it", () => {
  const voted = ["approved", "grace", "pending", "frozen"].map((s) => relay(s, s));
  const notes = [...voted, { agent: "stranger" }].map(({ agent }) => ({ agent, note: note() }));
  assert.deepEqual(
    callRelays(voted, notes).map((r) => r.agent),
    ["approved", "grace"],
  );
  assert.deepEqual(callRelays([relay("quiet", "approved")], notes), [], "it says nothing");
});

test("a relay that is off, or names no usable place, is left out", () => {
  const voted = [relay("a", "approved")];
  const bad = [
    note({ calls: false }),
    note({ at: undefined }),
    note({ at: "192.168.1.1:3478" }),
    note({ key: "short" }),
    note({ key: undefined }),
    "null",
    "[]",
    "7",
    "not json",
    "",
  ];
  for (const text of bad) assert.deepEqual(callRelays(voted, [{ agent: "a", note: text }]), [], text);
  assert.equal(callRelays(voted, [{ agent: "a", note: note() }]).length, 1);
});

test("the seed's note says what it does, without a place", () => {
  assert.deepEqual(readNote('{"wakes":true,"calls":true}'), {
    ...{ wakes: true, calls: true, at: null, key: null },
  });
});

test("only an address on the open internet is a place", () => {
  for (const at of ["8.8.8.8:3478", "101.180.1.2:1", "172.32.0.1:65535"])
    assert.equal(publicAddress(at), at);
  for (const at of [
    "127.0.0.1:3478",
    "10.0.0.1:3478",
    "172.16.4.1:3478",
    "172.31.255.255:3478",
    "192.168.1.1:80",
    "169.254.169.254:80",
    "100.64.0.1:3478",
    "0.0.0.0:3478",
    "224.0.0.1:3478",
    "255.255.255.255:3478",
    "192.0.0.1:3478",
    "192.0.2.1:3478",
    "198.18.0.1:3478",
    "198.51.100.1:3478",
    "203.0.113.5:3478",
    "010.0.0.1:3478",
    "0x7f.0.0.1:3478",
    "2130706433:3478",
    "256.1.1.1:3478",
    "8.8.8.8",
    "8.8.8.8:0",
    "8.8.8.8:65536",
    "8.8.8.8:3478?transport=udp",
    "router.local:3478",
    "relay.example.org:3478",
    "[::1]:3478",
    "[2606:4700::1111]:3478",
    " 8.8.8.8:3478",
    "8.8.8.8:3478\n",
    null,
    42,
  ])
    assert.equal(publicAddress(at), null, String(at));
});

test("a phone's pass names the call, and only the relay can open its box", async () => {
  const { default: sodium } = await import("libsodium-wrappers");
  await sodium.ready;
  const { writePass } = await import("../../ui/src/lib/holo/callRelay.ts");
  const { ORIGINAL } = sodium.base64_variants;
  const pair = sodium.crypto_box_keypair();
  const pass = await writePass(sodium.to_base64(pair.publicKey, ORIGINAL), "call-1");
  const [own, room, box] = pass.username.split(":");
  assert.deepEqual([own, room], ["own", "call-1"]);
  const opened = sodium.crypto_box_seal_open(
    sodium.from_base64(box, ORIGINAL),
    pair.publicKey,
    pair.privateKey,
  );
  assert.equal(sodium.to_string(opened), pass.credential);
  assert.equal(pass.credential.length, 32);
});
