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
| `PORT` | `8080`, **set by hand on `seed-node`**: with a TCP proxy for another port, Railway sets `PORT` to that one, and the site answers 502 (28 Dec 2026, 19 minutes). The gateway listens here and proxies the app websocket on `/ws` |
| `CALL_RELAY_ADDRESS` | `host:port` where phones reach the relay for calls (ADR 0201). On Railway leave it out: Settings → Networking → TCP Proxy with port 3478 sets it. `CALL_RELAY_PORT` changes 3478 |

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

## The reset of `claude/release-reset` (PR #642)

The rules of all three networks change (ADR 0184, 0188, 0191), so merging starts new, empty networks. Why it
is done this way is in ADR 0198. **The owner says when.** Everything written on live until then stays behind; it
is all made up. Accounts stay.

**Don't change `GENERATION` in `services/gateway/src/wipe.rs`,** now or on the way back. A new value clears
the server's volume: everybody would be signed out and there would be nothing to go back to.

### Before
1. The full tests are green on the last commit (the PR lists them), and `main` has nothing newer that the PR
   doesn't have. If it has, merge it into the branch, run `bash scripts/build-happ.sh` and
   `bash scripts/check-dna-hashes.sh`, and test again.
2. Write down the server's answer to `/readyz` and `/founding-key`. The key must be the `founding_key` in
   `dnas/directory/dna.yaml`: `curl https://seed-node-production.up.railway.app/founding-key`.
3. Write down the commit `main` is on now: that is what going back means.
4. Railway: the volume of `seed-node` has room for a second network, about as much again as it uses now.
5. Take a backup of that volume in Railway if the plan has them. It holds everyone's keys, so nowhere else.
6. The two people who are to be the founders have a browser open, and time in the next half hour.

### Doing it
1. Merge the PR. Railway builds the server (about 10 minutes, the site can't be used for part of it), GitHub
   the desktop apps and the Android app (about an hour).
2. Wait until `/readyz` answers 200, `cells.dnas` in it has the three hashes in `happ/dna-hashes.txt`, and
   `/founding-key` still gives the same key.
3. **The two founders sign up first, each with a new account, on the website.** The first two sign-ups on a new
   network become its founders and first moderators (ADR 0135), and only in a browser. An account from before the
   reset stays signed in but isn't a founder. Both write down their 24 words.
4. Check that Platform > Moderators shows exactly those two.
5. Put the demo content back, from a computer with the repo, `npm ci` done and Chromium
   (`npx playwright install chromium`). The folder gets the demo people's words: keep it, outside the repo.
   ```
   SP_DEMO_LIVE=1 SP_GATEWAY=https://seed-node-production.up.railway.app \
     bash scripts/demo-data.sh https://ui-production-333c.up.railway.app ~/social-production-demo
   ```
   It refuses while there aren't two founders, so that demo people can't take their place.
   Start it soon after step 4 and let it run (30 to 60 minutes). It votes with nine people, which is enough
   while no more than 12 were active this week, the two founders among them. With more, the parts with holding
   bodies, funds and loans don't pass their votes: the founders then support
   the bodies too, and the same command is run again with `ONLY=commons` before it.
6. Everybody with an app installs the new version. **An old app stays on the old network**, where nobody is any more.

### Checking afterwards
- A page that was open and signed in before: after a reload it is still signed in, as the same person, with the
  same name. The same with a passkey, and with the 24 words in another browser.
- An app that was installed before: after its update it opens signed in, with the same name.
- Signed out: the feed, a project page, the map, a profile, Platform > Moderators > Activity.
- Signed in: write a post, vote and change the vote, a chat between two people, a call.
- The server's log says `hosted accounts migrated` or nothing about it, no `profile didn't come across`, and
  its memory (`rssMb` in `/readyz`) is not much more than the old version's: it runs both networks for 30 days.
- Somebody who had taken a device away from their account does it again (Settings > Devices).

### If it goes wrong
**Going back is possible for the server and the website, for 30 days.** The old network's data is still on the
volume. Make a PR that reverts the merge, and merge it (GitHub's Revert button does the first).
The old version finds its data and everybody is signed in as before. What was written on the new network is
gone from sight then, and new accounts have to sign up again.

**Going back is not possible for installed apps.** Android doesn't install an older version over a newer one, and
an app that has updated is on the new network. After a revert those people use the website, or remove the app and
install the old one, which takes their 24 words. So check the website well in the first hour, before the Android
build is out, and revert then if you have to.

**After 30 days** the old data is removed by itself, and going back means starting empty.

What was tried of all this, and what wasn't, is in the PR.
