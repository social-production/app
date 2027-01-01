#!/usr/bin/env node
// The real Linux app answers a call with its own engine (ADR 0212), in place of the bare program:
//   node services/call_engine/call.mjs tests/desktop/answers-call.mjs <app>
// which measures the sound both ways and the echo. Needs tauri-driver running and somebody signed in.
// An offer and candidates come in on stdin, one JSON object a line; the answer, candidates and states
// go out on stdout.
import { createInterface } from 'node:readline';

import { start } from './lib.mjs';

const say = (o) => console.log(JSON.stringify(o));
const app = await start(process.argv[2]);
let status = 0;
try {
  await app.signedIn('true');
  await app.until('the call engine', `return window.RTCPeerConnection?.ownEngine === true`);
  await app.js(`
    const said = (window.said = []);
    const peer = (window.peer = new RTCPeerConnection());
    const fail = (e) => said.push({ failed: String(e) });
    peer.onicecandidate = ({ candidate }) => candidate && said.push(candidate.toJSON());
    peer.onconnectionstatechange = () => said.push({ state: peer.connectionState });
    const ready = peer.microphone().catch(fail);
    window.told = async (o) => {
      await ready;
      if (o.offer) {
        await peer.setRemoteDescription({ type: 'offer', sdp: o.offer });
        await peer.setLocalDescription();
        said.push({ answer: peer.localDescription.sdp });
      } else if (o.candidate) await peer.addIceCandidate(o);
    };
    window.tell = (o) => window.told(o).catch(fail);`);
  let over = false;
  const input = createInterface({ input: process.stdin });
  input.on('line', (line) => void app.js('window.tell(arguments[0])', JSON.parse(line)));
  input.on('close', () => (over = true));
  while (!over) {
    for (const o of await app.js('return window.said.splice(0)')) {
      say(o);
      if (o.failed) throw new Error(o.failed);
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  await app.js('window.peer.close()');
} catch (error) {
  console.error(error);
  status = 1;
} finally {
  await app.close().catch(() => undefined);
}
process.exit(status);
