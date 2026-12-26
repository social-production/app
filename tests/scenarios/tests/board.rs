//! Platform moderators, the rolling weekly active count and deactivation (ADRs 0095, 0088,
//! 0121). Anyone volunteers and votes (ADR 0118); the replay seats and removes moderators; one
//! `Active` link per person an hour, from its day's path; a deactivated account's chain is closed,
//! and readers leave it out of votes and the active count from then on.

use holochain::prelude::*;
use holochain::sweettest::{await_consistency, SweetCell, SweetConductorBatch};
use serde::{Deserialize, Serialize};

mod common;

const DAY_US: i64 = 24 * 60 * 60 * 1_000_000;
const WEEK_US: i64 = 7 * DAY_US;
const HOUR_US: i64 = 60 * 60 * 1_000_000;

#[derive(Serialize, Debug)]
struct BoardVote {
    account: AgentPubKey,
    vote: String,
}

#[derive(Deserialize, Debug)]
struct BoardRow {
    agent: AgentPubKey,
    standing: String,
    yes: u32,
    no: u32,
    my_vote: Option<bool>,
}

#[derive(Deserialize, Debug)]
struct BoardView {
    weekly_active: u32,
    quorum: u32,
    rows: Vec<BoardRow>,
}

#[derive(Deserialize, Debug, PartialEq)]
struct WeeklyActive {
    at: i64,
    count: u32,
}

/// ann, bob, cat and dan are founders, so the board's first moderators (ADR 0126); eve stands
/// for the board.
struct Net {
    conductors: SweetConductorBatch,
    cells: Vec<SweetCell>,
}

impl Net {
    fn agent(&self, i: usize) -> AgentPubKey {
        self.cells[i].agent_pubkey().clone()
    }

    async fn call<I, O>(&self, i: usize, func: &str, payload: I) -> O
    where
        I: Serialize + std::fmt::Debug,
        O: serde::de::DeserializeOwned + std::fmt::Debug,
    {
        let zome = self.cells[i].zome("identity");
        self.conductors[i].call(&zome, func, payload).await
    }

    async fn refused<I: Serialize + std::fmt::Debug>(
        &self,
        i: usize,
        func: &str,
        payload: I,
    ) -> bool {
        let zome = self.cells[i].zome("identity");
        let r: Result<ActionHash, _> = self.conductors[i].call_fallible(&zome, func, payload).await;
        r.is_err()
    }

    async fn vote(&self, i: usize, vote: &str) -> ActionHash {
        self.vote_on(i, 4, vote).await
    }

    async fn vote_on(&self, i: usize, account: usize, vote: &str) -> ActionHash {
        let v = BoardVote {
            account: self.agent(account),
            vote: vote.into(),
        };
        self.call(i, "vote_board", v).await
    }

    /// `account`'s row, if it is on the board.
    async fn row(&self, i: usize, account: usize) -> Option<BoardRow> {
        let me = self.agent(account);
        self.board(i).await.rows.into_iter().find(|r| r.agent == me)
    }

    async fn board(&self, i: usize) -> BoardView {
        self.call(i, "get_board", ()).await
    }

    async fn settle(&self) {
        await_consistency(&self.cells).await.expect("consistency");
    }
}

#[tokio::test(flavor = "multi_thread")]
async fn moderators_active_weeks_and_deactivation() {
    let mut conductors = SweetConductorBatch::standard(5).await;
    let cells = common::directory_network(&mut conductors, 4).await;
    let net = Net { conductors, cells };
    founders_are_the_first_moderators(&net).await;
    volunteers_are_seated_and_removed(&net).await;
    one_active_link_an_hour(&net).await;
    a_deactivated_chain_is_closed(&net).await;
    common::shut_down(net.conductors).await;
}

/// ADR 0126: the four founders are seated before anyone acts; votes still remove them.
async fn founders_are_the_first_moderators(net: &Net) {
    for founder in 0..4 {
        let row = net.row(4, founder).await.expect("seated");
        assert_eq!(row.standing, "moderator", "founder {founder}");
    }
    assert!(net.row(4, 4).await.is_none(), "eve isn't a founder");
    // ann backs bob; eve's one no isn't enough to remove dan, three are (approval under 66%).
    net.vote_on(0, 1, "yes").await;
    net.vote_on(4, 3, "no").await;
    net.settle().await;
    assert_eq!(net.row(4, 1).await.map(|r| r.yes), Some(1));
    assert!(net.row(4, 3).await.is_some(), "dan stays");
    for i in [0, 1] {
        net.vote_on(i, 3, "no").await;
        net.settle().await;
    }
    assert!(net.row(4, 3).await.is_none(), "dan removed");
    let dan: bool = net.call(0, "is_moderator", net.agent(3)).await;
    assert!(!dan);
}

async fn volunteers_are_seated_and_removed(net: &Net) {
    // Everyone active this week: the rolling count is 5, so the quorum is 4 votes.
    for i in 1..4 {
        let _: bool = net.call(i, "record_active", ()).await;
    }
    let _: ActionHash = net.call(4, "volunteer_board", true).await;
    assert!(
        net.refused(
            4,
            "vote_board",
            BoardVote {
                account: net.agent(4),
                vote: "yes".into()
            }
        )
        .await
    );
    net.settle().await;
    let board = net.board(4).await;
    assert_eq!((board.weekly_active, board.quorum), (5, 4));
    assert_eq!(
        net.row(4, 4).await.map(|r| r.standing),
        Some("candidate".into())
    );
    // Four yes votes seat eve; two turning to no take her under 66% and remove her at once.
    for i in 0..4 {
        net.vote(i, "yes").await;
    }
    net.settle().await;
    let moderates: bool = net.call(0, "is_moderator", net.agent(4)).await;
    assert!(moderates);
    net.vote(1, "no").await;
    net.vote(2, "no").await;
    net.settle().await;
    assert!(net.row(4, 4).await.is_none(), "removed");
    // Volunteering again makes a candidate with the votes standing (2 yes, 2 no); bob's yes
    // reaches 75% and seats her.
    let _: ActionHash = net.call(4, "volunteer_board", true).await;
    net.settle().await;
    assert_eq!(
        net.row(4, 4).await.map(|r| r.standing),
        Some("candidate".into())
    );
    net.vote(1, "yes").await;
    net.settle().await;
    let row = net.row(1, 4).await.expect("on the board");
    assert_eq!(
        (row.standing.as_str(), row.yes, row.no, row.my_vote),
        ("moderator", 3, 1, Some(true))
    );
    // A neutral vote withdraws cat's no; withdrawing the candidacy leaves the board.
    net.vote(2, "neutral").await;
    let _: ActionHash = net.call(4, "volunteer_board", false).await;
    net.settle().await;
    assert!(net.row(4, 4).await.is_none(), "withdrawn");
}

async fn one_active_link_an_hour(net: &Net) {
    // Volunteering and voting already wrote everyone's link within the hour.
    let wrote: bool = net.call(0, "record_active", ()).await;
    assert!(!wrote, "one an hour");
    let eve: bool = net.call(4, "record_active", ()).await;
    assert!(!eve, "one an hour");
    let today = Timestamp::now().as_micros().div_euclid(DAY_US);
    assert!(
        net.refused(0, "submit_active_link", today).await,
        "a second link within the hour"
    );
    assert!(
        net.refused(4, "submit_active_link", today + 1).await,
        "tomorrow's path"
    );
    assert!(
        net.refused(4, "submit_active_link", today - 1).await,
        "yesterday's path"
    );
    net.settle().await;
    // The seven days before now: the four founders and eve, New or not (ADR 0118).
    let now: WeeklyActive = net.call(4, "weekly_active", None::<Timestamp>).await;
    assert_eq!(now.count, 5);
    // An hour on everyone still counts; a week and an hour on, everyone has aged out.
    let soon = Timestamp::from_micros(now.at + HOUR_US);
    let later = Timestamp::from_micros(now.at + WEEK_US + HOUR_US);
    let at_soon: WeeklyActive = net.call(0, "weekly_active", Some(soon)).await;
    let at_later: WeeklyActive = net.call(0, "weekly_active", Some(later)).await;
    assert_eq!((at_soon.count, at_later.count), (5, 0));
}

async fn a_deactivated_chain_is_closed(net: &Net) {
    let none: Option<Timestamp> = net.call(0, "deactivated_since", net.agent(3)).await;
    assert!(none.is_none());
    let _: Timestamp = net.call(3, "deactivate_account", ()).await;
    let own: Option<Timestamp> = net.call(3, "deactivated_since", net.agent(3)).await;
    assert!(own.is_some());
    assert!(
        net.refused(3, "volunteer_board", true).await,
        "nothing is written after it"
    );
    net.settle().await;
    let seen: Option<Timestamp> = net.call(0, "deactivated_since", net.agent(3)).await;
    let since = seen.expect("readers see it");
    readers_leave_it_out(net, since).await;
}

#[derive(Serialize, Debug)]
struct StandingAt {
    agent: AgentPubKey,
    at: Timestamp,
}

/// ADR 0088's readers: from its deactivation on, dan has no vote and leaves the active count.
async fn readers_leave_it_out(net: &Net, since: Timestamp) {
    let at = |t: i64| StandingAt {
        agent: net.agent(3),
        at: Timestamp::from_micros(t),
    };
    let before: bool = net
        .call(0, "full_standing_before", at(since.as_micros() - 1))
        .await;
    let after: bool = net
        .call(0, "full_standing_before", at(since.as_micros()))
        .await;
    assert_eq!(
        (before, after),
        (true, false),
        "earlier votes stay, later ones don't"
    );
    let now: WeeklyActive = net.call(0, "weekly_active", None::<Timestamp>).await;
    assert_eq!(now.count, 4, "dan leaves the active count");
    let earlier: WeeklyActive = net
        .call(
            0,
            "weekly_active",
            Some(Timestamp::from_micros(since.as_micros() - 1)),
        )
        .await;
    assert_eq!(earlier.count, 5, "but counted before it");
}
