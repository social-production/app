//! Spaces nobody ever wrote in, told apart at once (ADR 0210).

use discussion_integrity::LinkTypes;
use hdk::prelude::*;

use crate::report_view;

/// What `list_messages` and `moderation` would say of a space, where nobody wrote or reported
/// anything (ADR 0210).
#[derive(Serialize, Deserialize, Debug)]
pub struct UnusedChat {
    pub messages: Option<ExternIO>,
    pub moderation: Option<ExternIO>,
}

/// Which of `spaces` have nothing to read, for a glance at many of them.
#[hdk_extern]
pub fn unused_chats(spaces: Vec<ActionHash>) -> ExternResult<Vec<UnusedChat>> {
    acting::only_reading();
    let lists = [
        LinkTypes::ChatMessages,
        LinkTypes::Takedowns,
        LinkTypes::Reports,
    ];
    let encode_none = || ExternIO::encode(Vec::<()>::new()).ok();
    Ok(acting::any_links(&spaces, &lists)?
        .into_iter()
        .map(|used| UnusedChat {
            messages: (!used[0] && !used[1]).then(encode_none).flatten(),
            moderation: (!used[2])
                .then(|| ExternIO::encode(report_view::visible()).ok())
                .flatten(),
        })
        .collect())
}
