# 0213. The Linux app starts on systems from 2024 on, and its window opens first

Status: accepted (2027-01-01). No DNA hash change, no reset, no new design. Changes
[0207](./0207-the-page-does-not-wait-for-the-node.md)'s order of a start and [0091](./0091-several-bootstrap-servers.md)'s way of choosing.

## Problem
- **The download didn't start on Linux systems older than about a year.** An app needs a C library at least as new as where
  it was built. `ubuntu-latest` on GitHub became Ubuntu 26.04 in December 2026, so the app and the WebKit in its AppImage asked for 2.43. On
  Ubuntu 24.04 (2.39) it ended at once with `version GLIBC_2.43 not found`. All tests ran where it was built, so none noticed.
- **The window waited for a server.** Before opening it, the app asked every server whether it is up and waited for the
  slowest answer, though it takes the first in its list. The last resort answers in 0.55 s from the US and costs 4 s when it is down; from
  far away even the first costs several round trips. A start on a real computer in Australia took 4.5 s (goal: 3 s).

## Decision
- **Linux is built on `ubuntu-24.04`**, named, not "latest". `tests/desktop/oldest-linux.mjs` reads what every program and
  library in the AppImage needs and fails above 2.39 (Ubuntu 24.04, Mint 22, Debian 13, Fedora 40). GitHub's cache is kept by system.
- **The window opens first.** The plugin is there from the start (`init_deferred`) and the node starts beside the window once a server is
  chosen (`start_node` in `native/src/lib.rs`), on computers and phones. What a page asks of the node waits for it, as since ADR 0207.
- **The first server in the list that answers is taken at once** (`servers::first_healthy`). One further up is still waited for, 4 s at most.

## Rejected
- **Starting with the server of last time, without asking:** when it is gone the device would be alone until its next start.
- **Ubuntu 22.04:** older systems still, but its normal support ends in April 2027.
