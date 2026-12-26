//! "Help the network while charging" (ADR 0183): a phone that keeps only its owner's things keeps
//! everything for a while, serves others when no computer does, and goes back. When the copy is
//! removed, nothing of the person's own goes with it.

use std::time::Duration;

mod common;

use archive::network_bytes;
use common::chat;
use common::phones::{Device, World};
use common::waiting::until;

const SOON: Duration = Duration::from_mins(3);

/// What the phone does when it is put on the charger, and when it is taken off.
async fn help(phone: &Device, on: bool) {
    let node = phone.conductors[0].raw_handle();
    node.help_network(on).await.expect("switch");
}

/// Until the phone holds all of the public networks.
async fn holds_everything(phone: &Device) -> Option<Duration> {
    let node = phone.conductors[0].raw_handle();
    until(SOON, || async {
        node.help_network(true).await.map_err(|e| e.to_string())?;
        node.holds_everything().await.map_err(|e| e.to_string())
    })
    .await
}

/// How many devices the server lists that keep everything, once that is `wanted`.
async fn keeping(world: &World, wanted: usize) -> Option<Duration> {
    until(SOON, || async {
        Ok(world.listed("directory").await.1 == wanted)
    })
    .await
}

/// How big the public networks' databases are, as the app measures it.
fn stored(phone: &Device, world: &World) -> u64 {
    let names: Vec<String> = world
        .dnas
        .iter()
        .map(|(_, d)| d.dna_hash().to_string())
        .collect();
    network_bytes(phone.conductors[0].db_path(), &names)
}

/// A new person's profile, on the seed, with their phone closed again.
async fn somebody(world: &World, seed: &Device, name: &str) -> holo_hash::AgentPubKey {
    let phone = world.phone().await;
    phone.write_profile(name).await.expect("profile");
    let on_seed = until(SOON, || seed.sees_profile(&phone.person)).await;
    assert!(on_seed.is_some(), "the seed never got {name}");
    let person = phone.person.clone();
    phone.close().await;
    person
}

#[tokio::test(flavor = "multi_thread")]
async fn a_phone_on_the_charger_serves_the_network() {
    let world = World::new("charger").await;
    let seed = world.seed().await;
    let ann = somebody(&world, &seed, "Ann").await;

    let helper = world.phone().await;
    assert_eq!(world.listed("directory").await.1, 1, "only the seed");
    let copied = holds_everything(&helper).await;
    println!("on the charger: it keeps everything after {copied:?}");
    let listed = keeping(&world, 2).await;

    // No computer is left: a new phone reads it from the helper.
    seed.close().await;
    let reader = world.phone().await;
    let served = until(SOON, || reader.sees_profile(&ann)).await;
    println!("a new phone reads from it after {served:?}");

    help(&helper, false).await;
    let light = keeping(&world, 0).await;
    println!("off the charger: it stopped saying so after {light:?}");
    reader.close().await;
    helper.close_last().await;
    assert!(copied.is_some(), "the helper never had everything");
    assert!(listed.is_some(), "the helper never said so");
    assert!(served.is_some(), "nobody served the new phone");
    assert!(light.is_some(), "the helper still says it keeps everything");
}

/// The next night the server is down. A phone that had everything before says so without anybody to
/// compare with. One that has only started to copy doesn't: it has nothing to serve.
#[tokio::test(flavor = "multi_thread")]
async fn only_a_phone_with_a_whole_copy_stands_in_for_the_server() {
    let world = World::new("night").await;
    let seed = world.seed().await;
    let ann = somebody(&world, &seed, "Ann").await;
    let mut helper = world.phone().await;
    let copied = holds_everything(&helper).await;
    help(&helper, false).await;
    helper.switch_off().await;
    seed.close().await;

    let beginner = world.phone().await;
    let other = world.phone().await;
    help(&beginner, true).await;
    // The usual wait before standing in is 20 s.
    tokio::time::sleep(Duration::from_secs(45)).await;
    let too_soon = world.listed("directory").await.1;

    helper.switch_on().await;
    help(&helper, true).await;
    let stands_in = until(SOON, || other.sees_profile(&ann)).await;
    println!("with the server away, others read from the phone after {stands_in:?}");
    beginner.close().await;
    other.close().await;
    helper.close_last().await;
    assert!(copied.is_some(), "the helper never had everything");
    assert_eq!(
        too_soon, 0,
        "a phone without a copy said it keeps everything"
    );
    assert!(stands_in.is_some(), "nobody stood in for the server");
}

/// The copy goes; everything of the person's own stays, also what they opened while helping.
#[tokio::test(flavor = "multi_thread")]
async fn removing_the_copy_takes_nothing_of_the_persons_own() {
    let world = World::new("remove").await;
    let seed = world.seed().await;
    let before = somebody(&world, &seed, "Opened before helping").await;
    let while_helping = somebody(&world, &seed, "Opened while helping").await;
    let after = somebody(&world, &seed, "Opened from the copy later").await;
    let never = somebody(&world, &seed, "Never opened").await;

    let mut phone = world.phone().await;
    let friend = world.phone().await;
    phone.write_profile("Me").await.expect("profile");
    friend.write_profile("Friend").await.expect("profile");
    let name = chat::seed_of(&phone.person);
    let mine = chat::start(&phone, &name, &friend.person).await;
    let theirs = chat::accept(&friend, SOON).await.expect("the invitation");
    chat::post(&phone, &mine, "first").await.expect("post");
    assert!(until(SOON, || phone.sees_profile(&before)).await.is_some());

    assert!(holds_everything(&phone).await.is_some(), "never copied");
    assert!(until(SOON, || phone.sees_profile(&while_helping))
        .await
        .is_some());
    chat::post(&friend, &theirs, "second").await.expect("post");
    let answered = until(SOON, || chat::reads(&phone, &mine, 2)).await;
    assert!(answered.is_some(), "the chat stopped while helping");
    let mine_too = phone.found_project().await.expect("project");
    help(&phone, false).await;
    // The app was closed and opened since; what is read from the copy now counts as well.
    phone.switch_off().await;
    phone.switch_on().await;
    assert!(until(SOON, || phone.sees_profile(&after)).await.is_some());

    let big = stored(&phone, &world);
    let node = phone.conductors[0].raw_handle();
    node.clone().remove_copy().await.expect("remove");
    let small = stored(&phone, &world);
    println!("with the copy {big} bytes, without {small}");

    // Nobody else is there: what this phone shows now is what it kept.
    seed.close().await;
    friend.close().await;
    // Opened again: a phone that keeps only its own things asks others who have just gone, also
    // for its own project, and waits a minute or more for each answer. Helping doesn't change that.
    phone.switch_off().await;
    phone.switch_on().await;
    for (who, what) in [
        (&phone.person, "their own profile"),
        (&before, "opened before"),
        (&while_helping, "opened while helping"),
        (&after, "opened from the copy later"),
    ] {
        let kept = until(SOON, || phone.sees_profile(who)).await;
        assert!(kept.is_some(), "gone: {what}");
    }
    let chat_kept = until(SOON, || chat::reads(&phone, &mine, 2)).await;
    assert!(chat_kept.is_some(), "the private chat lost messages");
    let project_kept = until(SOON, || phone.shows_project(&mine_too));
    assert!(project_kept.await.is_some(), "their own project is gone");
    let still = tokio::time::timeout(SOON, phone.sees_profile(&never)).await;
    assert_eq!(still, Ok(Ok(false)), "the copy is still there");
    assert!(small < big, "no space came back");
    phone.close_last().await;
}

/// After the copy was removed the phone can help again: it copies everything afresh, and doesn't
/// think it still has what is gone.
#[tokio::test(flavor = "multi_thread")]
async fn a_phone_can_help_again_after_removing_the_copy() {
    let world = World::new("again-help").await;
    let seed = world.seed().await;
    let ann = somebody(&world, &seed, "Ann").await;
    let helper = world.phone().await;
    assert!(holds_everything(&helper).await.is_some(), "never copied");
    let node = helper.conductors[0].raw_handle();
    node.clone().remove_copy().await.expect("remove");
    let gone = keeping(&world, 1).await;
    let again = holds_everything(&helper).await;
    println!("after removing it: everything again after {again:?}");
    seed.close().await;
    let reader = world.phone().await;
    let served = until(SOON, || reader.sees_profile(&ann)).await;
    println!("a new phone reads from it after {served:?}");
    reader.close().await;
    helper.close_last().await;
    assert!(gone.is_some(), "it still said it keeps everything");
    assert!(again.is_some(), "it never had everything again");
    assert!(served.is_some(), "it says it has everything, but doesn't");
}
