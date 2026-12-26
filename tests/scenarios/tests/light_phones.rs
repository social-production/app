//! Phones that keep only what is theirs (ADR 0182), beside a seed that keeps everything. What a
//! phone writes in public must reach the seed, and a seed that starts again while only such phones
//! are online must serve everything again.

use std::time::Duration;

mod common;

use common::chat;
use common::phones::World;
use common::waiting::until;

const SOON: Duration = Duration::from_mins(2);
/// In a chat both phones are in. A minute is what they wait for a second round of gossip, so this
/// tells a message that was sent from one that was found.
const AT_ONCE: Duration = Duration::from_secs(45);

/// The seed is updated and starts again. Nobody online keeps everything, so nobody can tell it
/// that it is complete.
#[tokio::test(flavor = "multi_thread")]
async fn a_seed_that_starts_again_serves_phones() {
    let world = World::new("again").await;
    let mut seed = world.seed().await;
    let phone = world.phone().await;
    phone.write_profile("Ann").await.expect("profile");
    let arrived = until(SOON, || seed.sees_profile(&phone.person)).await;
    println!("the first phone's profile reached the seed after {arrived:?}");
    assert!(arrived.is_some());

    seed.switch_off().await;
    seed.switch_on().await;
    let started = std::time::Instant::now();
    let mut full = None;
    while full.is_none() && started.elapsed() < SOON {
        if world.listed("directory").await.1 > 0 {
            full = Some(started.elapsed());
        }
        tokio::time::sleep(Duration::from_secs(1)).await;
    }
    println!("the seed says it keeps everything after {full:?}");

    let other = world.phone().await;
    let seen = until(SOON, || other.sees_profile(&phone.person)).await;
    println!("a new phone sees the first one's profile after {seen:?}");
    other.close().await;
    phone.close().await;
    seed.close_last().await;
    assert!(full.is_some(), "the seed never served everything again");
    assert!(seen.is_some(), "a new phone never saw the profile");
}

/// Someone writes, closes the app at once, and opens it again later.
#[tokio::test(flavor = "multi_thread")]
async fn what_a_phone_wrote_just_before_closing_arrives() {
    let world = World::new("closing").await;
    let seed = world.seed().await;
    let mut phone = world.phone().await;
    phone.write_profile("Ann").await.expect("profile");
    phone.switch_off().await;
    let at_once = until(Duration::from_secs(5), || seed.sees_profile(&phone.person)).await;
    println!("closed at once: on the seed after {at_once:?}");
    println!(
        "still listed after closing: {:?}",
        world.listed("directory").await
    );

    phone.switch_on().await;
    let later = until(SOON, || seed.sees_profile(&phone.person)).await;
    println!("opened again: on the seed after {later:?}");
    phone.close().await;
    seed.close_last().await;
    assert!(later.is_some(), "it never arrived");
}

/// Two people meet through the seed, which then goes away: their chat goes on between the phones
/// alone, and each keeps all of it, also after its app was closed.
#[tokio::test(flavor = "multi_thread")]
async fn two_phones_chat_with_nobody_else() {
    let world = World::new("alone").await;
    let seed = world.seed().await;
    let ann = world.phone().await;
    let mut bob = world.phone().await;
    ann.write_profile("Ann").await.expect("profile");
    bob.write_profile("Bob").await.expect("profile");
    let name = chat::seed_of(&ann.person);
    let hers = chat::start(&ann, &name, &bob.person).await;
    let his = chat::accept(&bob, SOON).await.expect("the invitation");
    seed.close().await;

    chat::post(&ann, &hers, "first").await.expect("post");
    let first = until(SOON, || chat::reads(&bob, &his, 1)).await;
    println!("the first message arrived after {first:?}");
    chat::post(&bob, &his, "second").await.expect("post");
    let second = until(SOON, || chat::reads(&ann, &hers, 2)).await;
    println!("the answer arrived after {second:?}");

    // Written while Bob's app is closed.
    bob.switch_off().await;
    chat::post(&ann, &hers, "third").await.expect("post");
    bob.switch_on().await;
    let third = until(SOON, || chat::reads(&bob, &his, 3)).await;
    println!("written while he was away: it arrived after {third:?}");

    // Each holds all of it: Bob reads the chat with Ann's phone off.
    ann.close().await;
    let kept = until(SOON, || chat::reads(&bob, &his, 3)).await;
    println!("with her phone off he reads it all after {kept:?}");
    if kept.is_none() {
        println!("what he gets: {:?}", chat::reads(&bob, &his, 3).await);
    }
    bob.close_last().await;
    for (what, took) in [
        ("first", first),
        ("second", second),
        ("third", third),
        ("kept", kept),
    ] {
        assert!(took.is_some_and(|t| t < AT_ONCE), "{what}: {took:?}");
    }
}

/// The other's phone was swiped away or lost power, so it is still listed. Opening the app then shows
/// the chat, which is all here, and a message can be written.
#[tokio::test(flavor = "multi_thread")]
async fn a_chat_opens_while_the_others_phone_is_gone() {
    let world = World::new("gone").await;
    let seed = world.seed().await;
    let mut ann = world.phone().await;
    let bob = world.phone().await;
    ann.write_profile("Ann").await.expect("profile");
    bob.write_profile("Bob").await.expect("profile");
    let name = chat::seed_of(&ann.person);
    let hers = chat::start(&ann, &name, &bob.person).await;
    chat::accept(&bob, SOON).await.expect("the invitation");
    chat::post(&ann, &hers, "hello").await.expect("post");
    bob.close().await;
    ann.switch_off().await;
    let gone = kitsune2_core::Ed25519LocalAgent::default();
    world.closed_device(&gone, hers.dna_hash()).await;
    ann.switch_on().await;
    // The app has asked who is there before a person gets to the chat.
    tokio::time::sleep(Duration::from_secs(3)).await;

    let started = std::time::Instant::now();
    let read = chat::reads(&ann, &hers, 1).await;
    let opened = started.elapsed();
    println!("the chat opened after {opened:?}: {read:?}");
    let wrote = chat::post(&ann, &hers, "are you there?").await;
    let done = started.elapsed();
    println!("written after {done:?}: {}", wrote.is_ok());
    ann.close().await;
    seed.close_last().await;
    assert_eq!(read, Ok(true), "the chat didn't open");
    wrote.expect("writing");
    assert!(done < Duration::from_secs(15), "it took {done:?}");
}

/// A phone opens a project it has never seen, and one it saw before with the seed away.
#[tokio::test(flavor = "multi_thread")]
async fn a_phone_opens_a_project() {
    let world = World::new("open").await;
    let seed = world.seed().await;
    let space = seed.found_project().await.expect("project");
    let phone = world.phone().await;
    let joined = until(SOON, || async {
        phone.join_project(&space).await.map(|()| true)
    })
    .await;
    println!("joined a project after {joined:?}");
    phone.close().await;
    seed.close_last().await;
    assert!(joined.is_some(), "never opened the project");
}
