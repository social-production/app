//! Tests for the index kept in a file (`kept.rs`).

use super::*;
use crate::index::tests::card;
use crate::markers::{ActivityPlace, CardPlace};

fn full() -> ProjectCard {
    let place = CardPlace {
        latitude: -37.8,
        longitude: 144.96,
        precision: "exact".into(),
    };
    ProjectCard {
        help: Some(crate::cards::HelpCard::default()),
        scheduled_at: Some(5),
        usual_at: Some(6),
        moderation: Some("hidden".into()),
        latest_update: Some("Moved".into()),
        activities: vec![CardActivity {
            id: "a".into(),
            title: "Dig".into(),
            starts_at: 1,
            ends_at: 2,
            label: "Shed".into(),
            place: ActivityPlace::Own(place.clone()),
            committed: 1,
            minimum: 2,
        }],
        place: Some(place),
        online: true,
        picture: Some("p".into()),
        cover: Some("c".into()),
        fund: Some(crate::FundCard {
            id: "f".into(),
            title: "Spades".into(),
            raised: 1,
            total: 2,
            currency: "USD".into(),
            donors: 1,
            deadline: 9,
            stage: "raising".into(),
            band: "mid".into(),
        }),
        links: KINDS
            .into_iter()
            .map(|kind| CardLink {
                to: Some("b".into()),
                to_seed: None,
                kind,
                out: true,
                active: true,
                at: 3,
            })
            .collect(),
        ..card("Garden", 3, 10)
    }
}

fn file(name: &str) -> std::path::PathBuf {
    std::env::temp_dir().join(format!("kept-{name}-{}.json", std::process::id()))
}

async fn write(path: &Path, people: Vec<PersonCard>) -> Option<u64> {
    let (projects, everyone) = (ProjectIndex::default(), PeopleIndex::default());
    projects.replace(vec![full()]).await;
    everyone.remember(people).await;
    let mut last = None;
    keep(path, "v1", &projects, &everyone, &mut last)
        .await
        .expect("written");
    last
}

#[tokio::test]
async fn everything_comes_back_as_it_was() {
    let path = file("whole");
    let bot = PersonCard {
        agent: "bot".into(),
        name: "Bot".into(),
        bio: "Beep".into(),
        paused: true,
    };
    write(&path, vec![bot]).await;
    let (projects, people) = (ProjectIndex::default(), PeopleIndex::default());
    assert!(restore(&path, "v1", &projects, &people).await);
    let back = projects.by_id().await;
    assert_eq!(format!("{:?}", back["Garden"]), format!("{:?}", full()));
    assert_eq!(people.paused().await, ["bot"]);
    // Somebody it doesn't have may have joined just before the restart.
    assert_eq!(people.knows("bot").await, Some(true));
    assert_eq!(people.knows("new").await, None);
    let _ = std::fs::remove_file(&path);
}

#[tokio::test]
async fn another_network_or_a_broken_file_is_not_used() {
    let path = file("other");
    let (projects, people) = (ProjectIndex::default(), PeopleIndex::default());
    assert!(!restore(&path, "v1", &projects, &people).await);
    write(&path, Vec::new()).await;
    assert!(!restore(&path, "v2", &projects, &people).await);
    std::fs::write(&path, b"{\"version\":\"v1\",\"cards\":[{}]").expect("written");
    assert!(!restore(&path, "v1", &projects, &people).await);
    assert!(projects.by_id().await.is_empty());
    let _ = std::fs::remove_file(&path);
}

#[tokio::test]
async fn the_same_lists_are_written_once() {
    let path = file("once");
    let mut last = write(&path, Vec::new()).await;
    std::fs::remove_file(&path).expect("there");
    let (projects, people) = (ProjectIndex::default(), PeopleIndex::default());
    projects.replace(vec![full()]).await;
    keep(&path, "v1", &projects, &people, &mut last)
        .await
        .expect("kept");
    assert!(!path.exists());
    projects.replace(vec![card("Bikes", 1, 1)]).await;
    keep(&path, "v1", &projects, &people, &mut last)
        .await
        .expect("kept");
    assert!(path.exists());
    let _ = std::fs::remove_file(&path);
}
