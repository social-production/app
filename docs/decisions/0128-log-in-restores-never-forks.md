# 0128. Logging in restores the account and never starts a second chain

Status: accepted (2026-12-01)

## Context
On 1 Dec the owner's PC session logged in to a new desktop with maya_k's phrase twice. Both
times the restore never finished and, after two minutes, `native/src/account.rs` started a
fresh chain under the same key: a fork. Both copies were removed before they published, so
maya_k is unharmed.

- Holochain's restore asks the network for the person's chain and accepts a head only when
  `restore_chain_quorum` peers (default 2) agree. On our network one node, the seed, holds most
  people's history, so the restore waits forever.
- The fallback to a fresh chain (ADR 0035, for phrases from before a network reset) then forks
  the account. A fork is what Holochain warrants: once the second chain publishes, any peer can
  warrant the agent, and a warranted chain can never be restored (`RestoreOutcome::PermanentFailure`).
- The gateway (`services/gateway/src/node/restore.rs`) had the same fallback after 45 s.

## Decision
1. **One holder is enough.** `restore_chain_quorum` is 1 on the desktop
   (`vendor/holochain-conductor-runtime`, `RESTORE_CHAIN_QUORUM`) and on the seed node. Every
   record is signed by the person's key, so a peer can't invent history, only offer an older
   head; step 2 makes the holder's head the final one, and the peers that do answer must still
   agree unanimously.
2. **Hosted copies stop first.** A desktop log-in sends the signed retirement (ADR 0092) to every
   gateway *before* restoring (it used to be after), so nothing writes to the chain while it moves.
   The seed keeps the network's data: other people stay hosted there.
3. **A log-in never starts a fresh chain.**
   - Desktop: `open_account` with `restore` waits for as long as the history takes; the UI shows
     "Bringing your history from the network" with Cancel, which uninstalls the half-installed
     app (nothing was written). A warranted chain is reported, not replaced.
   - Gateway: a restore answers 503 "still on its way" after a minute and carries on in the
     background; the UI asks again (up to ten times). A warranted chain is 409.
4. **An unknown phrase is asked about, not given an account.** Before restoring, the desktop asks
   the gateways: a retirement that hit a hosted copy, or `GET /account/known?agent=` (hosted here,
   or the directory has a profile, from the archivist's people index). If every gateway that
   could tell says no, the log-in stops with "No account with this recovery phrase on this
   network". The gateway's own restore refuses the same way (404). Creating an account is the
   sign-up flow, with a new phrase. With no gateway reachable (seedless), the desktop restores
   and waits.

No DNA changes: no reset.

## Consequences
- Logging in with an existing phrase on a new desktop is safe again once this ships (the nightly
  desktop build). Until then, don't.
- A phrase from before a network reset no longer gets a quiet new account: its owner signs up.
- An account whose only holder is offline waits (and can be cancelled) instead of forking.
- An account with a chain but no profile (sign-up interrupted before the profile) counts as
  unknown and its owner is sent to sign up again.
- Not covered: one agent used on two desktops at once still forks; retiring only reaches
  gateways. Private networks (clones) after a restore still need checking.
- `tests/scenarios/tests/restore.rs`: a desktop restores from the seed alone and carries on from
  its head; with the default quorum it never finishes.
