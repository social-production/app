# Deployment

## Railway project `social-production-p2p` (ADR 0014)

Separate from the live FastAPI project `social-production`, so nothing is shared.

| Service | Source | Volume | Public URL used by |
|---|---|---|---|
| `bootstrap` | `deploy/bootstrap/Dockerfile` (`deploy/railway/bootstrap.json`) | none | every conductor (bootstrap + relay) |
| `seed-node` | `deploy/seed-node/Dockerfile` (`deploy/railway/seed-node.json`) | `/data` (conductor DB, lair keystore, `gateway.sqlite`) | UI (`/account/*`, `/session/resume`, `/ws`) |
| `ui` | `ui/build` served statically | none | people |

**Watch paths (2026-12-01):** `seed-node` and `bootstrap` rebuild only when their own sources
change (`build.watchPatterns` in their `deploy/railway/*.json`): for the seed node, the Rust
workspace, zomes, DNAs, the hApp, `services/`, `vendor/` and its Dockerfile. Before this, every
push to main (a docs or UI change too) restarted the seed node, and people saw "could not
connect to Holochain Conductor API" for the ~10 minutes it took to come back. The `ui` service
still rebuilds on every push (it restarts in seconds). If a seed change ever fails to deploy,
check these patterns first. Railway reads them only if the service's config file path is set
to the JSON above.

### seed-node environment

| Var | Meaning |
|---|---|
| `LAIR_PASSPHRASE` | unlocks the keystore. **Losing it loses every hosted agent's key.** Store it in a password manager too |
| `BOOTSTRAP_URL` | `https://<bootstrap service domain>` |
| `RELAY_URL` | defaults to `BOOTSTRAP_URL` (same server) |
| `RP_ID` / `RP_ORIGIN` | the UI's domain and origin; passkeys are bound to them (e.g. `ui-production-333c.up.railway.app`, `https://ui-production-333c.up.railway.app`) |
| `POW_BITS` | signup proof-of-work difficulty (default 20; the test network uses 18) |
| `SIGNUPS_PER_IP_PER_DAY` | default 50 while this is a prototype (owner, 2026-11-16; was 5) |
| `SLEEP_AFTER_MINUTES` | default 10: browser accounts nobody has had open this long sleep until they come back (ADR 0149); `0` = never |
| `GEOCODING_*` | the place picker's search and reverse lookup (ADR 0079), one request a second for everybody together (ADR 0185): `GEOCODING_PROVIDER_URL` (default Nominatim), `GEOCODING_USER_AGENT`, `GEOCODING_CACHE_TTL_SECONDS` (86400), `GEOCODING_RATE_LIMIT` (30 per IP per `GEOCODING_RATE_LIMIT_WINDOW_SECONDS`, 60), `GEOCODING_TIMEOUT_SECONDS` (8), `GEOCODING_PROVIDER_API_KEY` (none); defaults need no setting |
| `RELAY_NAME` / `RELAY_AREA` | how the seed lists itself as a push relay (ADR 0150); default "Social Production seed", "Worldwide" |
| `RELAY_FCM_ACCOUNT` | the Firebase service-account JSON (whole file contents) this relay uses to wake Android phones. Unset: no Android pushes from this relay. **A secret** |
| `RELAY_APNS_KEY`, `RELAY_APNS_KEY_ID`, `RELAY_APNS_TEAM_ID`, `RELAY_APNS_TOPIC`, `RELAY_APNS_SANDBOX` | Apple's `.p8` push key (PEM contents, **a secret**), its key id, the team id, the app's bundle id, and `1` for development builds. Unset: no iPhone pushes from this relay |
| `PORT` | set by Railway. The gateway listens here and proxies the app websocket on `/ws` |

The seed node is one process (ADR 0023). The conductor is embedded in the gateway, there is no
admin websocket, and the app interface listens on localhost only behind `/ws`.

### Deploy loop

Push `main`, CI runs `scripts/check-all.sh`, Railway rebuilds the services, and then you check
`https://<seed-node>/readyz` = 200. Each milestone ends with a numbered Grokbot retest sheet.

## Versions

- **Holochain** is pinned in three places that move together: `flake.nix` (`holonix main-0.7`),
  `Cargo.toml` (`hdi`/`hdk`/`holochain`), `ui/package.json` (`@holochain/client 0.21.x`), plus
  `HOLOCHAIN_VERSION` in the seed-node Dockerfile.
- **DNA versioning.** Any integrity-zome change makes a new DNA hash, and therefore a new, empty network.
  Before launch that's fine (wipe and redeploy). After launch, integrity changes ship as a
  new hApp version, and data moves by **genesis roll-up**: the new DNA's genesis cites the
  final state of the old network (the design sheet's "schema evolution"). Coordinator-only changes
  hot-swap without a new network. Prefer them.
- **Reproducible DNAs.** A DNA hash is a hash of its WASM, and nodes only meet if their hashes
  match. `scripts/build-zomes.sh` strips machine paths (`--remap-path-prefix`), and Docker
  pins the exact Rust of the Nix shell (`rust:1.95.0`). Verified in M0: identical hashes from
  the Nix build and the seed-node Docker build. Bump both together.
- **Breaking-change rule.** Bump `happ.yaml`'s DNA network seed only on a deliberate network reset,
  never by accident.

## Who runs the network (privacy and child safety pages)
The pages at `/privacy` and `/child-safety` show [brackets] until these are set. The repo is public, so
set them where each build runs, never here:

| On Railway (service `ui`) | GitHub secret (desktop and phone apps) | What |
| --- | --- | --- |
| `VITE_SP_OPERATOR` | `SP_OPERATOR` | the operator's name |
| `VITE_SP_CONTACT` | `SP_CONTACT` | the contact address |
| `VITE_SP_POLICY_DATE` | `SP_POLICY_DATE` | when the policy last changed |
| `VITE_SP_SERVER_COUNTRY` | `SP_SERVER_COUNTRY` | the country the servers are in |
