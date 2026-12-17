//! Photos on threads and requests, and editing your own posts, threads and comments (ADR
//! 0151), all without an integrity change: edits are chat messages by the author. Deleting a
//! post is in `deletes.rs`.

use holochain::prelude::*;
use serde::{Deserialize, Serialize};

mod common;

use common::net::{charter, Charter, Net};

/// Mirrors `discussion_integrity::Attachment`.
#[derive(Serialize, Deserialize, Debug, Clone, PartialEq)]
struct Attachment {
    kind: String,
    name: String,
    mime: String,
    size: u32,
    chunks: Vec<ActionHash>,
}

#[derive(Serialize, Debug)]
struct PostInput {
    body: String,
    reply_to: Option<ActionHash>,
    attachments: Vec<Attachment>,
}

#[derive(Deserialize, Debug)]
struct MessageView {
    id: ActionHash,
    body: String,
    attachments: Vec<Attachment>,
    edited_at: Option<Timestamp>,
}

#[derive(Deserialize, Debug, PartialEq)]
struct Version {
    attachments: Vec<Attachment>,
    title: Option<String>,
    text: Option<String>,
    edited_at: Option<Timestamp>,
}

#[derive(Serialize, Debug)]
struct EditPost {
    title: Option<String>,
    text: String,
    attachments: Vec<Attachment>,
}

#[derive(Serialize, Debug)]
struct EditMessage {
    message: ActionHash,
    body: String,
    attachments: Vec<Attachment>,
}

async fn photo(net: &Net, i: usize, name: &str) -> Attachment {
    let bytes = serde_bytes::ByteBuf::from(vec![7u8; 2048]);
    let chunk: ActionHash = net.call(i, "discussion", "upload_chunk", bytes).await;
    Attachment {
        kind: "image".into(),
        name: name.into(),
        mime: "image/jpeg".into(),
        size: 2048,
        chunks: vec![chunk],
    }
}

fn comment(body: &str, attachments: Vec<Attachment>) -> PostInput {
    PostInput {
        body: body.into(),
        reply_to: None,
        attachments,
    }
}

/// Threads and help requests are spaces like posts: their founder adds photos the same way.
#[tokio::test(flavor = "multi_thread")]
async fn threads_and_requests_carry_photos() {
    for mode in ["thread", "help-request"] {
        let net = Net::with_charter(2, 1, &format!("{mode}-photos"), charter(mode)).await;
        let mess = photo(&net, 0, "mess.jpg").await;
        let _: ActionHash = net
            .call(0, "discussion", "set_post_media", vec![mess.clone()])
            .await;
        net.settle().await;
        let seen: Vec<Attachment> = net.call(1, "discussion", "post_media", ()).await;
        assert_eq!(seen, vec![mess], "{mode}: the reader gets the photo");
        let comments: Vec<MessageView> = net.call(1, "discussion", "list_messages", ()).await;
        assert!(comments.is_empty(), "{mode}: the photos are not a comment");
        net.shut_down().await;
    }
}

/// A thread's founder edits its title, words and photos; readers see the newest, marked edited.
#[tokio::test(flavor = "multi_thread")]
async fn a_founder_edits_their_thread() {
    let thread = Charter {
        title: "Tomatoes in shade?".into(),
        description: "Which kinds cope?".into(),
        ..charter("thread")
    };
    let net = Net::with_charter(2, 1, "thread-edits", thread).await;
    let before: Version = net.call(1, "discussion", "post_version", ()).await;
    assert_eq!(before.edited_at, None, "never edited");

    let edit = |text: &str, attachments| EditPost {
        title: Some("Tomatoes in part shade?".into()),
        text: text.into(),
        attachments,
    };
    let theirs: Result<ActionHash, String> = net
        .try_call(1, "discussion", "edit_post", edit("Mine now.", Vec::new()))
        .await;
    assert!(theirs.is_err(), "only the founder edits it");

    let bed = photo(&net, 0, "bed.jpg").await;
    let _: ActionHash = net
        .call(
            0,
            "discussion",
            "edit_post",
            edit("Which kinds cope? Mine get 4 h of sun.", vec![bed.clone()]),
        )
        .await;
    let mine: Version = net.call(0, "discussion", "post_version", ()).await;
    assert_eq!(
        mine.text.as_deref(),
        Some("Which kinds cope? Mine get 4 h of sun."),
        "seen at once"
    );
    let _: ActionHash = net
        .call(
            0,
            "discussion",
            "edit_post",
            edit("Which kinds cope with 4 h of sun?", Vec::new()),
        )
        .await;
    net.settle().await;
    let seen: Version = net.call(1, "discussion", "post_version", ()).await;
    assert_eq!(seen.title.as_deref(), Some("Tomatoes in part shade?"));
    assert_eq!(
        seen.text.as_deref(),
        Some("Which kinds cope with 4 h of sun?"),
        "the newest"
    );
    assert!(seen.attachments.is_empty(), "the photo was removed");
    assert!(seen.edited_at.is_some(), "marked edited");
    let comments: Vec<MessageView> = net.call(1, "discussion", "list_messages", ()).await;
    assert!(comments.is_empty(), "edits are not comments");
    net.shut_down().await;
}

/// A comment's author edits it: its id stays, its words and photos change, it reads edited,
/// and a feed row reads its photos now. Nobody else can edit it.
#[tokio::test(flavor = "multi_thread")]
async fn an_author_edits_their_comment() {
    let net = Net::with_charter(2, 1, "comment-edits", charter("thread")).await;
    let tomato = photo(&net, 1, "tomato.jpg").await;
    let id: ActionHash = net
        .call(
            1,
            "discussion",
            "post_message",
            comment("Tommy Toe.", vec![tomato.clone()]),
        )
        .await;
    net.settle().await;

    let edit = |body: &str, attachments| EditMessage {
        message: id.clone(),
        body: body.into(),
        attachments,
    };
    let theirs: Result<ActionHash, String> = net
        .try_call(
            0,
            "discussion",
            "edit_message",
            edit("Not yours.", Vec::new()),
        )
        .await;
    assert!(theirs.is_err(), "only its author edits it");

    let crop = photo(&net, 1, "crop.jpg").await;
    let _: ActionHash = net
        .call(
            1,
            "discussion",
            "edit_message",
            edit(
                "Tommy Toe, in a shady corner.",
                vec![tomato.clone(), crop.clone()],
            ),
        )
        .await;
    net.settle().await;
    for i in 0..2 {
        let comments: Vec<MessageView> = net.call(i, "discussion", "list_messages", ()).await;
        assert_eq!(comments.len(), 1, "agent {i}: one comment, not two");
        let c = &comments[0];
        assert_eq!(c.id, id, "agent {i}: the same comment");
        assert_eq!(c.body, "Tommy Toe, in a shady corner.");
        assert_eq!(c.attachments, vec![tomato.clone(), crop.clone()]);
        assert!(c.edited_at.is_some(), "agent {i}: marked edited");
        let photos: Vec<Attachment> = net
            .call(i, "discussion", "message_photos", id.clone())
            .await;
        assert_eq!(
            photos,
            vec![tomato.clone(), crop.clone()],
            "agent {i}: the row's photos"
        );
    }

    deleted_with_its_edits(&net, &id, crop).await;
    net.shut_down().await;
}

/// Deleting the edited comment takes its edits too; a photo-only comment is fine.
async fn deleted_with_its_edits(net: &Net, id: &ActionHash, crop: Attachment) {
    let _: () = net
        .call(1, "discussion", "delete_message", id.clone())
        .await;
    net.settle().await;
    let comments: Vec<MessageView> = net.call(0, "discussion", "list_messages", ()).await;
    assert!(comments.is_empty(), "gone with its edits");
    let only: ActionHash = net
        .call(1, "discussion", "post_message", comment("", vec![crop]))
        .await;
    let comments: Vec<MessageView> = net.call(1, "discussion", "list_messages", ()).await;
    assert_eq!(comments.iter().map(|c| &c.id).collect::<Vec<_>>(), [&only]);
}
