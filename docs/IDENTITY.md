# Identity

## The person and their devices (ADR 0022, 0175)

**The 24-word recovery phrase is a 32-byte seed** (BIP-39 words encoding the raw bytes, with no
password stretching). It makes the **person key**, an Ed25519 key that is who someone is everywhere:
memberships, votes, chats and invitations name it. The same words are the same person on any node or
app, and anyone holding the words can act as them. The person key is used to sign and is then
forgotten: no device or server keeps it, and it has no chain.

**Each device writes with a key of its own**, on its own chain, so any number work at once and none
can fork another. Its chain starts with a **pass** (the membrane proof in every network): "this key
acts for this person", signed by the person key or by a device that has one, at most 8 in a row.
Records cite their writer's pass, and the rules read the person from it (`pass_proof`,
`migrate_proof::Origin`; coordinators use the `acting` crate, never `agent_info` for who someone
is). A key without a pass is its own person (tests, the seed's own agent).

The words also make the **letterbox key** (a new one per `turn`), which all of a person's devices
hold: invitations and private notes (read marks, settings, blocks) are sealed to it.

Names are not unique. People are shown as `Name · tag`, where the tag is 4 characters of the
agent key (`ui/src/lib/domain/people.ts`).

## Hosted agents (browser / PWA users), ADR 0010 and 0023

The seed node hosts one device for each person who signs up in a browser. Everything happens in
`services/gateway` (one process with the conductor embedded and no admin port):

The **recovery phrase is always enough** to sign in (ADR 0027). Passkeys are an optional shortcut,
offered only on devices with their own passkey store, and never as a USB security key.

| Step | Browser | Gateway (`/account/*`) |
|---|---|---|
| Sign up | makes 24 words, shows them, asks for 3 back; solves a proof-of-work; sends the 32-byte seed with its own new signing key | `open` (signup): checks proof-of-work + per-IP limit, makes a key for its copy, signs that key's pass with the seed, installs the person's app (`person-<person key>`), grants the browser's key, returns a session + **device secret** |
| Sign in (phrase) | 24 words → seed | `open` (signin): person must exist on this node; if not, the browser retries as **restore** (the same person, on one more device) |
| Save a passkey (optional) | after sign-in, only if the device can store one | `passkey/start` needs the device secret; the passkey is then bound to the agent |
| Sign in (passkey) | device passkey or phone (QR); never a USB key | `login/*`: credential id → agent, grants a new device key |
| Reload | sends its signing public key | `/session/resume` issues a new token (no prompt) |

The gateway database holds only agent keys, passkey public data and device signing keys.
There are no names, emails or passwords.

**Custodial while hosted:** the seed node holds its own device key for each hosted person and their
letterbox key (unlocked by `LAIR_PASSPHRASE`), so it can act for them, but it never keeps the words. The
person can take their identity to any node or app, and can remove the website as a device. All browsers
signed in here share that one device; the gateway lists them and signs each out.

## Usernames
A profile's name is a username with web's rules: 3–32 letters, numbers, hyphens or underscores,
no spaces, and no leading, trailing or repeated separators (`sp_core::handle`, enforced by the
directory DNA). A P2P network can't keep names unique. Two people may pick the same one, and the key
tag shown next to it (`ann · 7NFm`) tells them apart.

## Zome-call signing

Holochain 0.7 requires every app-websocket zome call to be signed. A browser signs with its
**own** key pair, which the gateway granted access with a capability secret. That key cannot sign as the
person's agent; it can only call that person's zomes. Knowing the public half is useless
without the private half. Revoking a device means deleting its grant. Clone cells
(projects in M2, chats in M4) need a grant when they are created.

## Several devices (ADR 0145, 0175)

The desktop and phone apps run their own conductor and are devices like the website's copy. Sign up
makes 24 words on the device; Log in signs a pass for this device with them. No proof-of-work or
passkeys: those protect hosted accounts.

- **Add one** without the words: the new device shows a QR code and three words
  (`/link-device`), and a signed-in one confirms under Settings › Devices. `health/add_device` signs
  the pass, seals the letterbox key to the new device, and signs the code too, because passes are
  public and a server must not let a browser in on an old one (`account::let_in`).
- **Remove one** with the 24 words. The words sign a removal (`/account/removal`, or in the app
  itself), which is written down in each of the person's networks (`holo/devices.ts`). Readers ignore
  what that device writes afterwards, and what came through it, unless kept. The rest share a new
  letterbox, whose key waits for each, sealed to it.
- **On every start** a device checks whether it was removed (it then signs itself out), takes any
  letterbox key left for it, and says when it was last used (a sealed note).
- **Not covered:** a changed app on a removed device can still receive what private chats it was
  already in send, and see that a person's validators accept its writes; readers drop those.

## Founders (test network)

`dnas/directory/dna.yaml` lists the founders who start Full: **thebestdamn** and **BigBird** (keys in the
file). Changing the list is a new network (ADR 0028). The real launch uses fresh keys and a fresh network.

## Signup protection (ADR 0026)

Proof-of-work (`POW_BITS`, about a few seconds) plus a per-IP daily limit (`SIGNUPS_PER_IP_PER_DAY`).
New accounts start at **New** standing (no vote) until vouched, so bot accounts carry no weight.
