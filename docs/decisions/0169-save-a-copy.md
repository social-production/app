# 0169. "Save a copy": a chat as one file that opens without the app

Status: **accepted** (2026-12-23; the owner approved the drawing `docs/mockups/keep-safe-start-easy.html`).

## Context
Private chats live only on the devices (or hosted accounts) of the people in them. The 24 words bring an account back, but not a chat whose last holder is gone. People need something they can keep.

## Decision
- **One HTML file** per copy, from a chat's menu or for every private chat from Settings › Account. It opens in any browser with no internet and no app, and prints. Photos show in the page and files download from it. Both are inside the file unless turned off.
- **Nothing in it runs or loads:** everything people wrote is escaped, and a content policy allows only the page's own pictures and styles. A file that isn't a JPEG, PNG or WebP photo is always offered as a plain download, whatever its sender called it.
- **Password, off by default:** the page is encrypted with AES-256-GCM in 3 MB pieces, each bound to its place, under a key from PBKDF2 (SHA-256, 600,000 rounds). A small script in the file asks for the password. All of it is the browser's own Web Crypto, so the file needs no library.
- **Saying what is missing:** the popup names chats that couldn't be read, photos nobody online holds, and chats with more than 200 messages.
- **In the desktop app** the file goes to Downloads (`save_to_downloads`), because the app's window can't download on every system. It never replaces an existing file.

## Consequences
- **Only the newest 200 messages of a chat are saved:** `list_messages` hands over no more (`sp_core::chat::PAGE_MAX`). Older ones need a new coordinator function (no DNA change), offered in its own PR.
- A password copy needs a browser that runs scripts. The iPhone's file preview doesn't, so there the page says to open it in a browser. Not tried on a real phone.
- The whole copy is held in memory while it is made, so a chat with hundreds of MB of photos may fail on a small phone. Turning photos off avoids that.
- The offer before signing out is built with the sign-out fix, in another session.
