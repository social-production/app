//! Reports, removals and the board, as the takedown scenarios call them (ADR 0184).

use holochain::prelude::*;
use serde::{Deserialize, Serialize};

use super::net::Net;

#[derive(Serialize, Debug)]
pub struct ReportInput {
    pub reason: String,
    pub description: String,
}

#[derive(Serialize, Debug)]
pub struct MessageReportInput {
    pub message: ActionHash,
    pub reason: String,
    pub description: String,
}

#[derive(Serialize, Debug)]
pub struct ReportVoteInput {
    pub report: ActionHash,
    pub yes: bool,
}

#[derive(Deserialize, Debug)]
pub struct ReportView {
    pub id: ActionHash,
    pub reason: String,
    pub resolution: String,
}

#[derive(Deserialize, Debug)]
pub struct RemovalView {
    pub by: AgentPubKey,
}

#[derive(Deserialize, Debug)]
pub struct ModerationView {
    pub state: String,
    pub report: Option<ReportView>,
    pub removal: Option<RemovalView>,
    #[serde(default)]
    pub told: Vec<AgentPubKey>,
}

impl ModerationView {
    pub fn report_id(&self) -> ActionHash {
        self.report.as_ref().expect("a report").id.clone()
    }
}

#[derive(Deserialize, Debug)]
pub struct MessageModeration {
    pub id: ActionHash,
    pub moderation: ModerationView,
}

#[derive(Serialize, Debug)]
struct PostInput {
    body: String,
    reply_to: Option<ActionHash>,
}

#[derive(Deserialize, Debug)]
pub struct MessageView {
    pub id: ActionHash,
    pub author: AgentPubKey,
    pub body: String,
    pub removed: bool,
    pub reply_to: Option<ReplyRef>,
}

#[derive(Deserialize, Debug)]
pub struct ReplyRef {
    pub preview: String,
    pub deleted: bool,
}

#[derive(Deserialize, Debug)]
pub struct PutBackView {
    pub yes: u32,
    pub of: u32,
}

#[derive(Deserialize, Debug)]
pub struct TakedownView {
    pub id: ActionHash,
    pub by: AgentPubKey,
    pub item: ActionHash,
    pub kind: String,
    pub report: ActionHash,
    pub put_back: Option<PutBackView>,
    pub yes: u32,
    pub of: u32,
    pub may_vote: bool,
}

#[derive(Serialize, Debug)]
pub struct PutBackInput {
    pub takedown: ActionHash,
    pub yes: bool,
}

#[derive(Serialize, Debug)]
pub struct PointerInput {
    pub item: ActionHash,
    pub report: ActionHash,
    pub takedown: ActionHash,
}

#[derive(Serialize, Debug)]
pub struct BoardVote {
    pub account: AgentPubKey,
    pub vote: String,
}

pub fn removal(
    space: &ActionHash,
    item: &ActionHash,
    report: &ActionHash,
    seat: identity_integrity::Seat,
) -> identity_integrity::Takedown {
    identity_integrity::Takedown {
        space: space.clone(),
        item: item.clone(),
        listing: None,
        kind: "message".into(),
        report: report.clone(),
        seat,
        pass: None,
    }
}

impl Net {
    pub fn agent(&self, i: usize) -> AgentPubKey {
        self.cells[i].0.agent_pubkey().clone()
    }

    /// A call to the directory's identity zome.
    pub async fn directory<I, O>(&self, i: usize, func: &str, input: I) -> Result<O, String>
    where
        I: Serialize + std::fmt::Debug,
        O: serde::de::DeserializeOwned + std::fmt::Debug,
    {
        let zome = self.cells[i].0.zome("identity");
        Box::pin(self.conductors[i].call_fallible(&zome, func, input))
            .await
            .map_err(|e| format!("{e:?}"))
    }

    pub async fn post(&self, i: usize, body: &str, reply_to: Option<ActionHash>) -> ActionHash {
        let input = PostInput {
            body: body.into(),
            reply_to,
        };
        self.call(i, "discussion", "post_message", input).await
    }

    pub async fn report(&self, i: usize, message: &ActionHash, reason: &str) -> ModerationView {
        let input = MessageReportInput {
            message: message.clone(),
            reason: reason.into(),
            description: "test report".into(),
        };
        self.call(i, "discussion", "report_message", input).await
    }

    /// Yes or no on a report; what it adds up to then.
    pub async fn vote_report(&self, i: usize, report: &ActionHash, yes: bool) -> ModerationView {
        let voted = self.try_vote_report(i, report, yes).await;
        voted.expect("a vote")
    }

    pub async fn try_vote_report(
        &self,
        i: usize,
        report: &ActionHash,
        yes: bool,
    ) -> Result<ModerationView, String> {
        let input = ReportVoteInput {
            report: report.clone(),
            yes,
        };
        self.try_call(i, "discussion", "vote_report", input).await
    }

    pub async fn remove(&self, i: usize, report: &ActionHash) -> Result<ModerationView, String> {
        self.try_call(i, "discussion", "remove_item", report.clone())
            .await
    }

    /// What `i` sees of one message: its moderation state, `visible` when there is none.
    pub async fn state(&self, i: usize, message: &ActionHash) -> String {
        let found: Vec<MessageModeration> = self
            .call(i, "discussion", "message_moderation", vec![message.clone()])
            .await;
        found
            .into_iter()
            .next()
            .map_or("visible".into(), |m| m.moderation.state)
    }

    pub async fn message(&self, i: usize, id: &ActionHash) -> Option<MessageView> {
        let all: Vec<MessageView> = self.call(i, "discussion", "list_messages", ()).await;
        all.into_iter().find(|m| m.id == *id)
    }

    pub async fn takedowns(&self, i: usize) -> Vec<TakedownView> {
        self.directory(i, "takedowns", ()).await.expect("the list")
    }

    pub async fn put_back(&self, i: usize, takedown: &ActionHash) -> Result<(), String> {
        let input = PutBackInput {
            takedown: takedown.clone(),
            yes: true,
        };
        let done: Result<Vec<TakedownView>, String> =
            self.directory(i, "vote_put_back", input).await;
        done.map(|_| ())
    }

    pub async fn board_vote(&self, i: usize, account: usize, vote: &str) {
        let input = BoardVote {
            account: self.agent(account),
            vote: vote.into(),
        };
        let _: ActionHash = self
            .directory(i, "vote_board", input)
            .await
            .expect("a board vote");
    }
}
