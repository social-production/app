# 0178. The seed asks for new devices every 10 seconds

Status: **accepted** (2026-12-24).

## Context
Signing up in the desktop app sometimes hung for 60 s and failed ("Request timed out in
60000 ms: call_zome"), in CI's smoke test against the live seed. The connection was up, but in some of the
device's networks nothing came back: gossip rounds and every `get` timed out, for about two
minutes, and then everything flowed.

- Kitsune drops every message from an address at which it knows no agent, per network
  (`core_space.rs`, `is_any_agent_at_url_blocked`: no decision counts as blocked).
- A new connection introduces its agents in the "preflight". `holochain_p2p` 0.7.1 keeps one
  preflight for the whole node but fills it from one network at a time (`BootWrap::cache` is per
  network), so only the network that announced itself last is introduced.
- The others are learnt from the bootstrap server, which a node asks after 10, 20, 40… s, up to
  every **five minutes**. A seed that has run for a while is always at five minutes.

`tests/scenarios/tests/first_contact.rs` (one app, three networks, a seed up for 80 s): with the
default the seed answered after 23, 50 and 50 s; asking every 10 s, after 25, 25 and 25 s.

## Decision
The gateway sets `coreBootstrap` to `backoffMinMs` 5 000 (the default) and `backoffMaxMs` 10 000: with only
one of the two, Holochain ignores the setting for its networks. Apps keep the default: the seed is the
node a new device needs, and phones pay for traffic. It is a setting of the seed only, so apps
already installed benefit too.

## Consequences
- One small request per network the seed is in, every 10 s. Private chats are networks of their
  own while their people are awake here: raise the wait if that load ever shows.
- Two apps that meet without a seed can still wait up to five minutes for each other. The real fix is
  upstream (one preflight cache for all networks); until then we could patch `holochain_p2p`.
