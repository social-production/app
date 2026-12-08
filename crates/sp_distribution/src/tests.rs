use std::collections::BTreeSet;

use crate::*;

fn terms(rule: &str) -> Terms<'_> {
    Terms {
        rule,
        item: "Veggie boxes",
        quantity: Some(2),
        closes_after: Some(60),
        draw_after: Some(120),
        rotation: true,
    }
}

#[test]
fn each_rule_takes_only_its_settings() {
    assert_eq!(check_terms(&terms("lottery")), Ok(Rule::Lottery));
    let early_draw = Terms {
        draw_after: Some(50),
        ..terms("lottery")
    };
    assert!(check_terms(&early_draw).is_err());
    let first = Terms {
        closes_after: None,
        draw_after: None,
        ..terms("first_come")
    };
    assert_eq!(check_terms(&first), Ok(Rule::FirstCome));
    assert!(check_terms(&terms("first_come")).is_err(), "no draw");
    let equal = Terms {
        draw_after: None,
        quantity: None,
        ..terms("equal_shares")
    };
    assert_eq!(check_terms(&equal), Ok(Rule::EqualShares));
    let commons = Terms {
        quantity: None,
        closes_after: None,
        draw_after: None,
        rotation: false,
        ..terms("commons")
    };
    assert_eq!(check_terms(&commons), Ok(Rule::Commons));
    let rotating = Terms {
        rotation: true,
        ..commons.clone()
    };
    assert!(check_terms(&rotating).is_err());
    assert!(check_terms(&terms("by_need")).is_err());
    let blank = Terms {
        item: "  ",
        ..terms("lottery")
    };
    assert!(check_terms(&blank).is_err());
    let too_late = Terms {
        draw_after: Some(AFTER_MAX + 1),
        ..terms("lottery")
    };
    assert!(check_terms(&too_late).is_err());
    let at_once = Terms {
        closes_after: Some(0),
        ..terms("lottery")
    };
    assert!(check_terms(&at_once).is_err());
}

#[test]
fn nothing_opens_before_the_activity_starts() {
    let start = 1_000;
    assert_eq!(after(start, Some(2)), Some(start + 120_000_000));
    assert_eq!(after(start, None), None);
    assert!(!claim_open(Rule::FirstCome, start, None, start - 1));
    assert!(claim_open(Rule::FirstCome, start, None, start));
    let closes = after(start, Some(1));
    assert!(claim_open(Rule::Lottery, start, closes, start + 60_000_000));
    assert!(!claim_open(
        Rule::Lottery,
        start,
        closes,
        start + 60_000_001
    ));
    assert!(!withdraw_open(Rule::EqualShares, start, closes, start - 5));
}

fn claims(list: &[(u8, i64)]) -> Vec<Claim<u8>> {
    list.iter().map(|&(who, at)| Claim { who, at }).collect()
}

fn round(rule: Rule, rotation: bool) -> Round {
    Round {
        rule,
        start: 0,
        quantity: Some(2),
        closes: Some(100),
        draw: Some(200),
        rotation,
    }
}

#[test]
fn first_come_is_a_queue_and_rotation_goes_first() {
    let c = claims(&[(3, 30), (1, 10), (2, 20), (1, 40), (4, -5)]);
    let none = BTreeSet::new();
    let plain = Round {
        closes: None,
        draw: None,
        ..round(Rule::FirstCome, false)
    };
    let o = outcome(&plain, &c, &none, 0, 0);
    assert_eq!((o.order, o.given), (vec![1, 2, 3], 2));
    let rotating = Round {
        rotation: true,
        ..plain
    };
    let missed = BTreeSet::from([3]);
    assert_eq!(outcome(&rotating, &c, &missed, 0, 0).order, vec![3, 1, 2]);
}

#[test]
fn the_lottery_draws_once_and_the_same_everywhere() {
    let c = claims(&[(1, 10), (2, 20), (3, 30), (4, 40), (5, 150)]);
    let none = BTreeSet::new();
    let before = outcome(&round(Rule::Lottery, false), &c, &none, 7, 150);
    assert!(!before.decided);
    assert_eq!(before.given, 0);
    assert_eq!(before.order, vec![1, 2, 3, 4], "late entries don't count");
    let a = outcome(&round(Rule::Lottery, false), &c, &none, 7, 200);
    let b = outcome(&round(Rule::Lottery, false), &c, &none, 7, 999);
    assert!(a.decided);
    assert_eq!(a, b);
    assert_eq!(a.given, 2);
    let mut drawn = a.order.clone();
    drawn.sort_unstable();
    assert_eq!(drawn, vec![1, 2, 3, 4]);
    let missed = BTreeSet::from([4]);
    let rotated = outcome(&round(Rule::Lottery, true), &c, &missed, 7, 200);
    assert_eq!(
        rotated.order[0], 4,
        "who missed out last time is drawn first"
    );
}

#[test]
fn equal_shares_gives_everyone_before_the_cut_off() {
    let c = claims(&[(1, 10), (2, 20), (3, 120)]);
    let o = outcome(
        &round(Rule::EqualShares, false),
        &c,
        &BTreeSet::new(),
        0,
        150,
    );
    assert_eq!((o.order, o.given, o.decided), (vec![1, 2], 2, true));
}

#[test]
fn the_seed_ignores_the_order_claims_are_seen_in() {
    let a = seed_from(vec![vec![1, 2], vec![3, 4]]);
    let b = seed_from(vec![vec![3, 4], vec![1, 2]]);
    assert_eq!(a, b);
    assert_ne!(a, seed_from(vec![vec![1, 2]]));
}
