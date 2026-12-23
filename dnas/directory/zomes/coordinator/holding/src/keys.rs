//! A body's read-only Stripe key, sealed to each purchaser (ADR 0140 item 3): any purchaser's
//! desktop can open its own copy and confirm payments, and copies live on every full node, so
//! the key outlasts any one device or the seed. A purchaser who joins later gets a copy the next
//! time any purchaser holding one opens the app (`reshare`).

use acting::create_link;
use hdk::prelude::*;
use holding_integrity::LinkTypes;

use crate::guest_error;
use crate::read::purchasers;

/// What a `BodyKeys` tag holds: when the key was set (so a rolled key replaces the old one) and
/// the key sealed from the link's author to its target.
#[derive(Serialize, Deserialize, Debug)]
struct Sealed {
    set_at: Timestamp,
    sealed: XSalsa20Poly1305EncryptedData,
}

/// Stripe's restricted keys: `rk_live_…` or `rk_test_…`.
fn key_ok(key: &str) -> bool {
    (key.starts_with("rk_live_") || key.starts_with("rk_test_"))
        && key.len() <= 200
        && key.chars().all(|c| c.is_ascii_alphanumeric() || c == '_')
}

/// The body and each of its purchaser changes: where sealed copies hang.
fn bases(body: &ActionHash) -> ExternResult<Vec<AnyLinkableHash>> {
    let mut out = vec![AnyLinkableHash::from(body.clone())];
    for l in migrate_origin::get_links(
        LinkQuery::try_new(body.clone(), LinkTypes::BodyPurchasers)?,
        GetStrategy::Network,
    )? {
        out.push(l.target);
    }
    Ok(out)
}

/// Every sealed copy: (recipient, sealer, sealed).
fn copies(body: &ActionHash) -> ExternResult<Vec<(AgentPubKey, AgentPubKey, Sealed)>> {
    let mut out = Vec::new();
    for base in bases(body)? {
        for l in migrate_origin::get_links(
            LinkQuery::try_new(base, LinkTypes::BodyKeys)?,
            GetStrategy::Network,
        )? {
            let Some(to) = l.target.into_agent_pub_key() else {
                continue;
            };
            if let Ok(s) = ExternIO(l.tag.0).decode::<Sealed>() {
                out.push((to, l.author, s));
            }
        }
    }
    Ok(out)
}

fn seal_to(
    base: &AnyLinkableHash,
    to: &AgentPubKey,
    key: &str,
    set_at: Timestamp,
) -> ExternResult<()> {
    let me = agent_info()?.agent_initial_pubkey;
    let sealed =
        ed_25519_x_salsa20_poly1305_encrypt(me, to.clone(), key.as_bytes().to_vec().into())?;
    let tag = ExternIO::encode(Sealed { set_at, sealed }).map_err(|e| wasm_error!(e))?;
    create_link(
        base.clone(),
        to.clone(),
        LinkTypes::BodyKeys,
        LinkTag(tag.0),
    )?;
    Ok(())
}

/// Seal `key` to every current purchaser (the caller must be one). A new key replaces the old.
pub fn set(body: ActionHash, key: String) -> ExternResult<u32> {
    let key = key.trim().to_string();
    if !key_ok(&key) {
        return Err(guest_error(
            "Paste a restricted key from Stripe: it starts with rk_live_ or rk_test_.",
        ));
    }
    let me = agent_info()?.agent_initial_pubkey;
    let tip = purchasers(&body)?;
    if !tip.purchasers.contains(&me) {
        return Err(guest_error(
            "Only the body's purchasers hold its payment key.",
        ));
    }
    let base = tip
        .at
        .clone()
        .map_or_else(|| body.clone().into(), AnyLinkableHash::from);
    let set_at = sys_time()?;
    for p in &tip.purchasers {
        seal_to(&base, p, &key, set_at)?;
    }
    Ok(u32::try_from(tip.purchasers.len()).unwrap_or(u32::MAX))
}

/// The newest key sealed to the caller, and when it was set.
fn newest(body: &ActionHash) -> ExternResult<Option<(String, Timestamp)>> {
    let me = agent_info()?.agent_initial_pubkey;
    let mut mine: Vec<(AgentPubKey, Sealed)> = copies(body)?
        .into_iter()
        .filter(|(to, _, _)| *to == me)
        .map(|(_, from, s)| (from, s))
        .collect();
    mine.sort_by_key(|(_, s)| std::cmp::Reverse(s.set_at));
    for (from, s) in mine {
        let set_at = s.set_at;
        if let Ok(plain) = ed_25519_x_salsa20_poly1305_decrypt(me.clone(), from, s.sealed) {
            if let Ok(key) = String::from_utf8(plain.as_ref().to_vec()) {
                return Ok(Some((key, set_at)));
            }
        }
    }
    Ok(None)
}

/// The caller's copy of the key, for the desktop's payment checks; `None` without one.
pub fn open(body: ActionHash) -> ExternResult<Option<String>> {
    if !purchasers(&body)?
        .purchasers
        .contains(&agent_info()?.agent_initial_pubkey)
    {
        return Ok(None);
    }
    Ok(newest(&body)?.map(|(key, _)| key))
}

/// Seal the caller's newest key to current purchasers who lack it. Returns how many.
pub fn reshare(body: ActionHash) -> ExternResult<u32> {
    let me = agent_info()?.agent_initial_pubkey;
    let tip = purchasers(&body)?;
    if !tip.purchasers.contains(&me) {
        return Ok(0);
    }
    let Some((key, set_at)) = newest(&body)? else {
        return Ok(0);
    };
    let have: Vec<AgentPubKey> = copies(&body)?
        .into_iter()
        .filter(|(_, _, s)| s.set_at >= set_at)
        .map(|(to, _, _)| to)
        .collect();
    let base = tip
        .at
        .clone()
        .map_or_else(|| body.clone().into(), AnyLinkableHash::from);
    let mut sealed = 0;
    for p in tip.purchasers.iter().filter(|p| !have.contains(p)) {
        seal_to(&base, p, &key, set_at)?;
        sealed += 1;
    }
    Ok(sealed)
}
