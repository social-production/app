//! The answers a glance can give without a call (ADR 0210): what was never done in a space. One
//! person's 64 spaces took 448 reads for the bell, and 300 of them said "nothing".

use hdk::prelude::*;
use project_integrity::LinkTypes;

/// What the discussion zome says of a space nobody wrote in or reported.
#[derive(Serialize, Deserialize, Debug, Default)]
struct UnusedChat {
    messages: Option<ExternIO>,
    moderation: Option<ExternIO>,
}

/// For each of `spaces` and each of `reads`, its answer when nothing was ever added to what it
/// lists; `None` means: read it.
pub fn answers(spaces: &[ActionHash], reads: &[(String, String)]) -> Vec<Vec<Option<ExternIO>>> {
    // A shortcut only: when it fails, everything is read.
    let used = acting::any_links(spaces, &[LinkTypes::Proposals, LinkTypes::Activities]);
    let used = used.unwrap_or_default();
    let mut chats = chats(spaces).unwrap_or_default();
    let nothing = || ExternIO::encode(Vec::<()>::new()).ok();
    (0..spaces.len())
        .map(|i| {
            let never = |list: usize| used.get(i).is_some_and(|u| !u[list]);
            let mut chat = chats.get_mut(i).map(std::mem::take).unwrap_or_default();
            reads
                .iter()
                .map(|(_, read)| match read.as_str() {
                    "list_proposals" | "asset_decisions" | "plan_lead_changes" if never(0) => {
                        nothing()
                    }
                    "list_activities" if never(1) => nothing(),
                    "list_messages" => chat.messages.take(),
                    "moderation" => chat.moderation.take(),
                    _ => None,
                })
                .collect()
        })
        .collect()
}

fn chats(spaces: &[ActionHash]) -> ExternResult<Vec<UnusedChat>> {
    let answer = call(
        CallTargetCell::Local,
        ZomeName::from("discussion"),
        "unused_chats".into(),
        None,
        spaces,
    )?;
    match answer {
        ZomeCallResponse::Ok(io) => io.decode().map_err(|e| wasm_error!(e)),
        other => Err(space_scope::guest(&format!("{other:?}"))),
    }
}
