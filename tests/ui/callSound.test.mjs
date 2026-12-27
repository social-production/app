// The call screen is told when no sound can get through (27 Dec 2026: a silent call that kept counting).
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import './load.mjs';

let peer;
globalThis.RTCPeerConnection = class {
  iceConnectionState = 'new';
  connectionState = 'new';
  constructor() {
    peer = this;
  }
  close() {}
};
globalThis.Audio = class {
  setAttribute() {}
  remove() {}
};
globalThis.document = { body: { append() {} } };

const { createCallMedia } = await import('#lib/services/callMedia.ts');

let said;
let media;
beforeEach(() => {
  said = [];
  media = createCallMedia([], () => {}, (state) => said.push(state));
});

const ice = (state) => {
  peer.iceConnectionState = state;
  peer.oniceconnectionstatechange?.();
};
const whole = (state) => {
  peer.connectionState = state;
  peer.onconnectionstatechange?.();
};

test('no route: the connection fails while its ICE state stays disconnected', () => {
  ice('checking');
  ice('disconnected');
  whole('failed');
  assert.deepEqual(said, ['failed']);
});

test('a short drop is not called a failure, and coming back is ok', () => {
  ice('connected');
  ice('disconnected');
  whole('disconnected');
  ice('connected');
  assert.deepEqual(said, ['ok', 'ok']);
});

test('a call that is over says nothing more', () => {
  media.stop();
  whole('failed');
  assert.deepEqual(said, []);
});
