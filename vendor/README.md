# Vendored crates

Patched copies of upstream crates, applied workspace-wide with `[patch.crates-io]` in the root
`Cargo.toml`. Each patch is as small as possible and has an ADR. Drop the copy once upstream fixes it.

| Crate | Upstream | Patch | Why |
|---|---|---|---|
| `lair_keystore_api` 0.7.1 | crates.io (MIT OR Apache-2.0) | `MAX_FRAME` 8 KiB → 64 KiB in `src/sodium_secretstream.rs` | The conductor lists every key in one lair message on each app install; at 8 KiB a seed node stops installing after ~55 people (ADR 0034). |
| `holochain` 0.7.1 | crates.io (CAL-1.0) | `genesis_complete` no longer evicts modules (`src/core/ribosome/real_ribosome.rs`); the module cache has no time-to-idle (`real_ribosome/module_cache.rs`) | A reloaded module's machine code is added to wasmer's shared engine, which never frees it, so each new cell leaked ~100 MB; the seed node ran out of memory (ADR 0053). |
| `holochain` 0.7.1 (same copy) | | `Conductor::app_signals`, a public copy of the test-only `subscribe_to_app_signals` (`src/conductor/conductor.rs`) | The seed node hears its hosted people's notification signals in process to send them Web Push, without an app websocket per person (ADR 0108). |
| `holochain` 0.7.1 (same copy) | | `Ribosome::update_dna_def` rebuilds the zome dependency map (`src/core/ribosome.rs`, `zome_dependencies_of`) | A coordinator zome added by `UpdateCoordinators` failed `zome_info` ("Missing dependencies") until a restart, so a desktop updated to B3 never answered index asks (ADR 0127). |
| `holochain` 0.7.1 (same copy) | | `spawn_restore_orchestrator` retries a failed attempt every 5 s while the app is `AwaitingRestore` (`src/conductor/conductor.rs`) | Upstream stops at the first error until a restart; with log-in waiting for the restore (ADR 0128), one "database is locked" hung a desktop log-in forever (ADR 0137). |
| `holochain-conductor-runtime` 0.1.0 | crates.io (MIT OR Apache-2.0) | a public `Runtime::update_coordinators` (`src/runtime.rs`), the admin `UpdateCoordinators` request the crate otherwise keeps private | The desktop app gives the apps it installed earlier a release's new coordinator zomes; without it B3's `index_relay` never reached a desktop installed with B2 (ADR 0127). Also `restore_chain_quorum: 1` (`RESTORE_CHAIN_QUORUM` in `src/config.rs`), so a log-in restores from the one node that holds a person's history (ADR 0128). |
| `sysinfo` 0.38.4 | crates.io (MIT) | On iOS: `RTM_IFINFO2` defined locally (`src/unix/apple/network.rs`) and `open_files` returns `None` (`src/unix/apple/process.rs`) | The `libc` crate leaves those macOS symbols out for iOS, so `lair_keystore` (via `sysinfo ^0.38`) failed to compile for the iPhone app; 0.39.0 fails the same way (ADR 0143). |
| `netdev` 0.46.3 | crates.io (MIT) | On iOS `get_ipv6_addr_flags` returns the default flags (`src/os/darwin/ipv6_addr_flags.rs`) | `libc` has no `in6_ifreq` for iOS, so iroh's `netwatch` failed to compile for the iPhone app (ADR 0143). |
