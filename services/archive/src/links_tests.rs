use super::*;

fn hash(n: u8) -> ActionHash {
    ActionHash::from_raw_36(vec![n; 36])
}

fn half(id: u8, other: u8, sever: Option<u8>, status: &str) -> Half {
    Half {
        id: hash(id),
        created_at: Timestamp::from_micros(i64::from(id)),
        request: HalfRequest {
            other: Other {
                listing: hash(other),
            },
            sever: sever.map(hash),
        },
        status: status.into(),
    }
}

#[test]
fn approved_halves_are_voted_links_until_severed() {
    let sides = Sides {
        halves: vec![
            half(1, 50, None, "Approved"),
            half(2, 60, None, "Approved"),
            half(3, 70, None, "Open"),
            half(4, 60, Some(2), "Approved"),
            half(5, 50, Some(1), "Open"),
        ],
    };
    let links = voted(&sides);
    assert_eq!(links.len(), 2);
    assert!(links[0].active, "an open sever vote doesn't end a link");
    assert!(!links[1].active, "an approved sever does");
    assert_eq!(links[0].kind, "voted");
}

fn ask(n: u8, use_up: bool, status: &str, state: Option<&str>, mirrored: bool) -> RequestView {
    RequestView {
        request: AssetAsk {
            asset: hash(n),
            use_up,
            from: Timestamp::from_micros(1),
            for_space: Some(BorrowFor {
                seed: format!("seed-{n}"),
            }),
            source: mirrored.then(|| hash(99)),
        },
        status: status.into(),
        state: state.map(Into::into),
    }
}

fn asset(n: u8, category: &str) -> AssetView {
    AssetView {
        id: hash(n),
        asset: AssetFacts {
            category: category.into(),
            name: String::new(),
        },
    }
}

#[test]
fn passed_requests_for_other_spaces_are_automatic_links() {
    let requests = [
        ask(1, false, "passed", Some("out"), true),
        ask(2, false, "passed", Some("returned"), true),
        ask(3, true, "passed", None, true),
        ask(4, true, "passed", None, true),
        ask(5, false, "open", None, true),
        ask(6, false, "passed", Some("out"), false),
    ];
    let assets = [asset(3, "Food"), asset(4, "materials")];
    let links = moved(&requests, &assets);
    let kinds: Vec<(&str, bool)> = links.iter().map(|l| (l.kind, l.active)).collect();
    assert_eq!(
        kinds,
        [
            ("lent", true),
            ("lent", false),
            ("produce", true),
            ("used", true)
        ]
    );
    assert!(links.iter().all(|l| l.out && l.to_seed.is_some()));
}

#[test]
fn a_fund_that_bought_links_to_its_management_project() {
    let managers = BTreeMap::from([(hash(7), "manager".to_string())]);
    let funds = [
        ("done".to_string(), hash(7), 10),
        ("raising".to_string(), hash(7), 11),
        ("buying".to_string(), hash(8), 12),
    ];
    let links = funded(&funds, &managers, "here");
    assert_eq!(links.len(), 1);
    assert_eq!(links[0].to.as_deref(), Some("manager"));
    assert!(funded(&funds, &managers, "manager").is_empty());
}

#[test]
fn food_named_gifts_count_as_produce() {
    let mut pumpkins = asset(1, "other");
    pumpkins.asset.name = "Pumpkins".into();
    assert!(super::produce(&format!(
        "{} {}",
        pumpkins.asset.category, pumpkins.asset.name
    )));
    assert!(!super::produce("tools Ladder"));
}
