// Mobile networks that give every destination the next outside port (ADR 0200): the likely next ports
// are offered too, one side counting up and the other down, so that two such networks meet.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import './load.mjs';

const { atDoor, guesses, kindOf, likelyAfter, ownSocket } = await import('#lib/domain/callPorts.ts');

const line = (port, { type = 'srflx', ip = '203.0.113.7', own = 5000, proto = 'udp' } = {}) => ({
  candidate:
    `candidate:842163049 1 ${proto} 1677729535 ${ip} ${port} typ ${type}` +
    (type === 'host' ? '' : ` raddr 10.0.0.2 rport ${own}`) +
    ' generation 0 ufrag abcd network-cost 999',
  sdpMid: '0',
  sdpMLineIndex: 0,
  usernameFragment: 'abcd',
});
const ports = (list) => list.map((c) => Number(c.candidate.split(' ')[5]));

test('a router that changed the port: the next ones are offered, as ordinary candidates', () => {
  const more = likelyAfter(line(40000), [1, 2, 3]);
  assert.deepEqual(ports(more), [40001, 40002, 40003]);
  assert.equal(new Set(more.map((c) => c.candidate.split(' ')[0])).size, 3, 'each its own foundation');
  for (const c of more) {
    assert.match(c.candidate, / typ srflx raddr 10\.0\.0\.2 rport 5000 .*ufrag abcd/);
    assert.deepEqual([c.sdpMid, c.usernameFragment], ['0', 'abcd']);
    assert.equal(kindOf(c.candidate), 'guess');
  }
});

test('a home router that keeps the port, a local address, IPv6 and TCP: nothing to guess', () => {
  assert.deepEqual(likelyAfter(line(5000), [1]), []);
  assert.deepEqual(likelyAfter(line(40000, { type: 'host' }), [1]), []);
  assert.deepEqual(likelyAfter(line(40000, { ip: '2001:db8::1' }), [1]), []);
  assert.deepEqual(likelyAfter(line(40000, { proto: 'tcp' }), [1]), []);
  assert.deepEqual(likelyAfter({ candidate: '' }, [1]), []);
  assert.deepEqual(ports(likelyAfter(line(65534), [1, 2])), [65535]);
});

/** Two mobile networks: every port one side tries costs it the next number, `lost` of them taken by
 * other customers before it starts. Do they meet? */
function meet(round, lostA, lostB) {
  // What A tries are B's guesses, and the other way round; the n-th try leaves by the n-th port.
  const triesA = guesses(false, round);
  const triesB = guesses(true, round);
  return triesA.some((port, i) => triesB.indexOf(i + 1 + lostA) + 1 + lostB === port && triesB.includes(i + 1 + lostA));
}

test('two mobile networks meet within two tries, whatever others took meanwhile', () => {
  let once = 0;
  for (let a = 0; a <= 12; a++)
    for (let b = 0; b <= 12; b++) {
      assert.ok(meet(0, a, b) || meet(1, a, b), `${a} and ${b} taken`);
      once += meet(0, a, b) ? 1 : 0;
    }
  assert.ok(once > 60 && once < 110, 'about half at the first');
});

test('a new try that shifts the numbers by one still meets within four', () => {
  for (let a = 0; a <= 12; a++)
    for (let b = 0; b <= 12; b++)
      assert.ok([0, 1, 2, 3].some((round) => meet(round, a + (round ? 1 : 0), b)), `${a} and ${b}`);
});

test('a door on the hotspot leads to the same call', () => {
  const host = line(43670, { type: 'host', ip: '10.0.0.2' });
  assert.equal(ownSocket(host), '10.0.0.2:43670');
  assert.equal(ownSocket(line(1)), null);
  assert.equal(ownSocket(line(1, { type: 'host', ip: 'a1-b2.local' })), null);
  const door = atDoor(host, '192.168.43.1:7000');
  assert.match(door.candidate, /^candidate:\S+ 1 udp \d+ 192\.168\.43\.1 7000 typ host .*ufrag abcd/);
  assert.equal(kindOf(door.candidate), 'door');
});

test('kinds, never addresses', () => {
  assert.equal(kindOf(line(1, { type: 'host' }).candidate), 'host');
  assert.equal(kindOf(line(1).candidate), 'srflx');
  assert.equal(kindOf(line(1, { ip: '2001:db8::1' }).candidate), 'srflx6');
  assert.equal(kindOf(line(1, { type: 'host', ip: 'a1-b2.local' }).candidate), 'host-hidden');
  assert.equal(kindOf('nonsense'), 'other');
});
