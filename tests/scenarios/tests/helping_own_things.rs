//! Removing the copy a phone kept for others (ADR 0183), for somebody who has everything a person
//! can have: posts, votes, projects, a private chat, a private event and things of others they
//! opened. All of it stays, also when the app is closed half-way.

use std::time::Duration;

use holo_hash::ActionHash;
use holochain::sweettest::SweetCell;
use identity_integrity::{Feedback, FeedbackKind};

mod common;

use common::net::{charter, Scoped};
use common::phones::{Device, World};
use common::waiting::until;
use common::{chat, chat::open_private, chat::own_pass};

const SOON: Duration = Duration::from_mins(3);

#[derive(serde::Serialize, Debug)]
struct Message {
    body: String,
    reply_to: Option<ActionHash>,
}

#[derive(serde::Serialize, Debug)]
struct FeedbackVote {
    id: ActionHash,
    direction: Option<&'static str>,
}

#[derive(serde::Deserialize, Debug)]
struct FeedbackSeen {
    id: ActionHash,
    upvotes: u32,
    my_vote: Option<String>,
}

async fn say(who: &Device, space: &ActionHash, body: &str) {
    let input = Scoped {
        space: space.clone(),
        input: Message {
            body: body.into(),
            reply_to: None,
        },
    };
    let said: Result<ActionHash, _> = who
        .try_call(&who.commons, "discussion", "post_message", input)
        .await;
    said.expect("post in a project");
}

/// Whether `who` reads `count` posts in the project.
async fn reads(who: &Device, space: &ActionHash, count: usize) -> Result<bool, String> {
    let input = Scoped {
        space: space.clone(),
        input: (),
    };
    let all: Vec<serde::de::IgnoredAny> = who
        .try_call(&who.commons, "discussion", "list_messages", input)
        .await?;
    Ok(all.len() == count)
}

async fn suggest(who: &Device, title: &'static str) -> ActionHash {
    let input = Feedback {
        pass: None,
        kind: FeedbackKind::Suggestion,
        title: title.into(),
        description: "Please.".into(),
    };
    let made: Result<FeedbackSeen, _> = who
        .try_call(&who.directory, "identity", "create_feedback", input)
        .await;
    made.expect("feedback").id
}

async fn vote(who: &Device, id: &ActionHash) -> Result<bool, String> {
    let input = FeedbackVote {
        id: id.clone(),
        direction: Some("up"),
    };
    let voted: Option<FeedbackSeen> = who
        .try_call(&who.directory, "identity", "vote_feedback", input)
        .await?;
    Ok(voted.is_some())
}

async fn shows_feedback(who: &Device, id: &ActionHash, voted: bool) -> Result<bool, String> {
    let seen: Option<FeedbackSeen> = who
        .try_call(&who.directory, "identity", "get_feedback", id.clone())
        .await?;
    Ok(seen.is_some_and(|f| f.my_vote.is_some() == voted && f.upvotes == u32::from(voted)))
}

/// A private event of one's own, with a post in it.
async fn private_event(who: &Device) -> SweetCell {
    let seed = "private.birthday";
    let event = open_private(who, "project", seed, own_pass(who).await).await;
    let founded: Result<ActionHash, _> = who
        .try_call(&event, "project", "create_charter", charter("event"))
        .await;
    founded.expect("a private event");
    let post = Message {
        body: "Bring cake".into(),
        reply_to: None,
    };
    let said: Result<ActionHash, _> = who
        .try_call(&event, "discussion", "post_message", post)
        .await;
    said.expect("post in the event");
    event
}

async fn event_reads(who: &Device, event: &SweetCell) -> Result<bool, String> {
    let shown: Option<serde::de::IgnoredAny> =
        who.try_call(event, "project", "get_project", ()).await?;
    let posts: Vec<serde::de::IgnoredAny> = who
        .try_call(event, "discussion", "list_messages", ())
        .await?;
    Ok(shown.is_some() && posts.len() == 1)
}

/// What somebody else put on the network, all of it on the seed.
struct Theirs {
    who: holo_hash::AgentPubKey,
    project: ActionHash,
    feedback: ActionHash,
}

async fn somebody(world: &World, seed: &Device, name: &str, title: &'static str) -> Theirs {
    let phone = world.phone().await;
    phone.write_profile(name).await.expect("profile");
    let theirs = Theirs {
        who: phone.person.clone(),
        project: phone.found_project().await.expect("project"),
        feedback: suggest(&phone, title).await,
    };
    say(&phone, &theirs.project, "Welcome").await;
    let there = until(SOON, || async {
        Ok(seed.sees_profile(&theirs.who).await?
            && reads(seed, &theirs.project, 1).await?
            && seed.shows_project(&theirs.project).await?
            && shows_feedback(seed, &theirs.feedback, false).await?)
    });
    assert!(there.await.is_some(), "the seed never got all of {name}");
    phone.close().await;
    theirs
}

/// Everything the person has. Names what is missing.
struct Mine {
    chat: SweetCell,
    event: SweetCell,
    project: ActionHash,
    feedback: ActionHash,
    opened: Theirs,
    /// Founded while the phone helped, so it wasn't there when the copy began.
    while_helping: Option<ActionHash>,
}

impl Mine {
    async fn missing(&self, me: &Device) -> Vec<&'static str> {
        let mut missing = Vec::new();
        let mut note = |found: Option<Duration>, what| {
            if found.is_none() {
                missing.push(what);
            }
        };
        let t = Duration::from_mins(1);
        note(
            until(t, || me.sees_profile(&me.person)).await,
            "own profile",
        );
        note(
            until(t, || me.shows_project(&self.project)).await,
            "own project",
        );
        note(until(t, || reads(me, &self.project, 1)).await, "own post");
        let own_feedback = until(t, || shows_feedback(me, &self.feedback, false));
        note(own_feedback.await, "own feedback");
        let voted = until(t, || shows_feedback(me, &self.opened.feedback, true));
        note(voted.await, "own vote");
        note(
            until(t, || chat::reads(me, &self.chat, 2)).await,
            "private chat",
        );
        note(
            until(t, || event_reads(me, &self.event)).await,
            "private event",
        );
        let person = until(t, || me.sees_profile(&self.opened.who));
        note(person.await, "a profile they opened");
        let project = until(t, || me.shows_project(&self.opened.project));
        note(project.await, "a project they opened");
        let posts = until(t, || reads(me, &self.opened.project, 2));
        note(posts.await, "the posts there, theirs and one's own");
        if let Some(project) = &self.while_helping {
            note(
                until(t, || me.shows_project(project)).await,
                "own project made while helping",
            );
            note(
                until(t, || reads(me, project, 1)).await,
                "own post made while helping",
            );
        }
        missing
    }
}

async fn all_of_mine(me: &Device, friend: &Device, opened: Theirs) -> Mine {
    me.write_profile("Me").await.expect("profile");
    friend.write_profile("Friend").await.expect("profile");
    let chat = chat::start(me, &chat::seed_of(&me.person), &friend.person).await;
    let theirs = chat::accept(friend, SOON).await.expect("the invitation");
    chat::post(me, &chat, "first").await.expect("post");
    chat::post(friend, &theirs, "second").await.expect("post");
    let project = me.found_project().await.expect("project");
    say(me, &project, "Mine").await;
    let feedback = suggest(me, "My idea").await;
    let read = until(SOON, || async {
        Ok(me.sees_profile(&opened.who).await? && me.shows_project(&opened.project).await?)
    });
    assert!(read.await.is_some(), "never opened");
    say(me, &opened.project, "Hello").await;
    let voted = until(SOON, || vote(me, &opened.feedback)).await;
    assert!(voted.is_some(), "never voted");
    Mine {
        chat,
        event: private_event(me).await,
        project,
        feedback,
        opened,
        while_helping: None,
    }
}

async fn holds_everything(phone: &Device) -> Option<Duration> {
    let node = phone.conductors[0].raw_handle();
    until(SOON, || async {
        node.help_network(true).await.map_err(|e| e.to_string())?;
        node.holds_everything().await.map_err(|e| e.to_string())
    })
    .await
}

#[tokio::test(flavor = "multi_thread")]
async fn removing_the_copy_half_way_and_again_keeps_all_that_is_theirs() {
    let world = World::new("mine").await;
    let seed = world.seed().await;
    let opened = somebody(&world, &seed, "Opened", "Night mode").await;
    let never = somebody(&world, &seed, "Never opened", "Louder bells").await;
    let mut me = world.phone().await;
    let friend = world.phone().await;
    let mut mine = all_of_mine(&me, &friend, opened).await;
    assert_eq!(mine.missing(&me).await, [""; 0], "before helping");

    let copied = holds_everything(&me).await;
    println!("everything after {copied:?}");
    assert!(copied.is_some(), "never copied");
    let project = me.found_project().await.expect("project");
    say(&me, &project, "Made on the charger").await;
    mine.while_helping = Some(project);
    seed.close().await;
    friend.close().await;
    // Closed ever later while it removes: the app goes, and is opened again.
    for after_ms in [1, 40, 400, 1000, 2000] {
        let node = me.conductors[0].raw_handle();
        let time = Duration::from_millis(after_ms);
        let done = tokio::time::timeout(time, node.remove_copy()).await.is_ok();
        println!("closed {after_ms} ms into removing: finished {done}");
        me.switch_off().await;
        me.switch_on().await;
        assert_eq!(mine.missing(&me).await, [""; 0], "after {after_ms} ms");
        if done {
            break;
        }
        // On the charger again: half a copy isn't passed off as a whole one.
        let node = me.conductors[0].raw_handle();
        node.help_network(true).await.expect("help");
        tokio::time::sleep(Duration::from_secs(1)).await;
        assert_ne!(
            node.holds_everything().await.ok(),
            Some(true),
            "half a copy"
        );
    }
    let node = me.conductors[0].raw_handle();
    node.remove_copy().await.expect("remove");
    me.switch_off().await;
    me.switch_on().await;
    assert_eq!(mine.missing(&me).await, [""; 0], "after removing");
    // Not found, or an error about not finding it: this phone can't show it any more.
    let project = tokio::time::timeout(SOON, me.shows_project(&never.project)).await;
    let person = tokio::time::timeout(SOON, me.sees_profile(&never.who)).await;
    println!("what was never opened: {project:?} {person:?}");
    assert_ne!(project, Ok(Ok(true)), "the copy is still there");
    assert_eq!(person, Ok(Ok(false)), "the copy is still there");
    me.close_last().await;
}
