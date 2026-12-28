// Mobile networks that give every destination the next outside port (ADR 0200): the app notices
// it from two STUN servers and offers the likely next ports as well.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import './load.mjs';

const { GUESSES, kindOf, LikelyPorts } = await import('#lib/domain/callPorts.ts');

const line = (port, { type = 'srflx', ip = '203.0.113.7', base = 5000, proto = 'udp' } = {}) => ({
  candidate:
    `candidate:842163049 1 ${proto} 1677729535 ${ip} ${port} typ ${type}` +
    (type === 'host' ? '' : ` raddr 10.0.0.2 rport ${base}`) +
    ' generation 0 ufrag abcd network-cost 999',
  sdpMid: '0',
  sdpMLineIndex: 0,
  usernameFragment: 'abcd',
});
const ports = (list) => list.map((c) => Number(c.candidate.split(' ')[5]));

test('the same outside port for both servers: nothing to guess', () => {
  const likely = new LikelyPorts();
  assert.deepEqual(likely.after(line(5000, { type: 'host' })), []);
  assert.deepEqual(likely.after(line(40000)), []);
  assert.deepEqual(likely.after(line(40000)), []);
});

test('the next port for the second server: the ones after it are offered', () => {
  const likely = new LikelyPorts();
  likely.after(line(40000));
  const more = likely.after(line(40001));
  assert.deepEqual(ports(more), Array.from({ length: GUESSES }, (_, i) => 40002 + i));
  assert.equal(new Set(more.map((c) => c.candidate.split(' ')[0])).size, GUESSES, 'each its own foundation');
  for (const c of more) {
    assert.match(c.candidate, / typ srflx raddr 10\.0\.0\.2 rport 5000 .*ufrag abcd/);
    assert.equal(c.sdpMid, '0');
    assert.equal(c.usernameFragment, 'abcd');
    assert.equal(kindOf(c.candidate), 'guess');
  }
});

test('the answers may come in the other order', () => {
  const likely = new LikelyPorts();
  likely.after(line(40001));
  assert.equal(ports(likely.after(line(40000)))[0], 40002);
});

test('ports with no order in them are not guessed, nor ones past the last port', () => {
  const far = new LikelyPorts();
  far.after(line(40000));
  assert.deepEqual(far.after(line(51234)), []);
  const end = new LikelyPorts();
  end.after(line(65533));
  assert.deepEqual(ports(end.after(line(65534))), [65535]);
});

test('two networks on one device are not compared, nor IPv6 or TCP', () => {
  const likely = new LikelyPorts();
  likely.after(line(40000, { base: 5000 }));
  assert.deepEqual(likely.after(line(40001, { base: 5001 })), []);
  assert.deepEqual(likely.after(line(40001, { ip: '203.0.113.8' })), []);
  assert.deepEqual(likely.after(line(40002, { proto: 'tcp' })), []);
  assert.deepEqual(likely.after(line(40003, { ip: '2001:db8::1' })), []);
  assert.deepEqual(likely.after({ candidate: '' }), []);
});

test('kinds, never addresses', () => {
  assert.equal(kindOf(line(1, { type: 'host' }).candidate), 'host');
  assert.equal(kindOf(line(1).candidate), 'srflx');
  assert.equal(kindOf(line(1, { ip: '2001:db8::1' }).candidate), 'srflx6');
  assert.equal(kindOf(line(1, { type: 'host', ip: 'a1-b2.local' }).candidate), 'host-hidden');
  assert.equal(kindOf('nonsense'), 'other');
});
