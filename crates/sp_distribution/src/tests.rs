use std::collections::BTreeSet;

use crate::*;

fn terms(rule: &str) -> Terms<'_> {
    Terms {
        rule,
        item: "Veggie boxes",
        quantity: Some(2),
        rotation: true,
    }
}

#[test]
fn each_rule_takes_only_its_settings() {
    assert_eq!(check_terms(&terms("lottery")), Ok(Rule::Lottery));
    assert_eq!(check_terms(&terms("first_come")), Ok(Rule::FirstCome));
    let uncounted = Terms {
        quantity: None,
        ..terms("first_come")
    };
    assert!(
        check_terms(&uncounted).is_err(),
        "first come needs how many"
    );
    let equal = Terms {
        quantity: None,
        ..terms("equal_shares")
    };
    assert_eq!(check_terms(&equal), Ok(Rule::EqualShares));
    let commons = Terms {
        quantity: None,
        rotation: false,
        ..terms("commons")
    };
    assert_eq!(check_terms(&commons), Ok(Rule::Commons));
    assert!(!keeps_list(Rule::Commons) && keeps_list(Rule::Lottery));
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
    let none = Terms {
        quantity: Some(0),
        ..terms("lottery")
    };
    assert!(check_terms(&none).is_err());
}

fn claims(list: &[(u8, i64)]) -> Vec<Claim<u8>> {
    list.iter().map(|&(who, at)| Claim { who, at }).collect()
}

/// A hand-out starting at 100 with two to give.
fn round(rule: Rule, rotation: bool) -> Round {
    Round {
        rule,
        start: 100,
        quantity: Some(2),
        rotation,
    }
}

#[test]
fn first_come_serves_the_list_in_order_and_takes_walk_ups() {
    let c = claims(&[(3, 30), (1, 10), (2, 20), (1, 40), (4, 150)]);
    let none = BTreeSet::new();
    let o = outcome(&round(Rule::FirstCome, false), &c, &none, 0, 0);
    assert_eq!((o.order, o.given, o.decided), (vec![1, 2, 3, 4], 2, true));
}

#[test]
fn the_lottery_draws_at_the_hand_out_and_the_same_everywhere() {
    let c = claims(&[(1, 10), (2, 20), (3, 30), (4, 40), (5, 150)]);
    let none = BTreeSet::new();
    let before = outcome(&round(Rule::Lottery, false), &c, &none, 7, 99);
    assert!(!before.decided);
    assert_eq!(before.given, 0);
    assert_eq!(before.order, vec![1, 2, 3, 4, 5]);
    let a = outcome(&round(Rule::Lottery, false), &c, &none, 7, 100);
    let b = outcome(&round(Rule::Lottery, false), &c, &none, 7, 999);
    assert!(a.decided);
    assert_eq!(a, b);
    assert_eq!(a.given, 2);
    let mut drawn = a.order[..4].to_vec();
    drawn.sort_unstable();
    assert_eq!(drawn, vec![1, 2, 3, 4]);
    assert_eq!(
        (a.order[4], a.walk_ups),
        (5, 1),
        "joining after the start walks up behind the draw"
    );
    let missed = BTreeSet::from([4]);
    let rotated = outcome(&round(Rule::Lottery, true), &c, &missed, 7, 100);
    assert_eq!(
        rotated.order[0], 4,
        "who missed out last time is drawn first"
    );
}

#[test]
fn equal_shares_gives_everyone_on_the_list_at_the_start() {
    let c = claims(&[(1, 10), (2, 20), (3, 120)]);
    let o = outcome(
        &round(Rule::EqualShares, false),
        &c,
        &BTreeSet::new(),
        0,
        150,
    );
    assert_eq!(
        (o.order, o.given, o.decided, o.walk_ups),
        (vec![1, 2, 3], 2, true, 1)
    );
    let early = outcome(
        &round(Rule::EqualShares, false),
        &c,
        &BTreeSet::new(),
        0,
        50,
    );
    assert!(!early.decided, "the list can still grow");
}

#[test]
fn the_seed_ignores_the_order_claims_are_seen_in() {
    let a = seed_from(vec![vec![1, 2], vec![3, 4]]);
    let b = seed_from(vec![vec![3, 4], vec![1, 2]]);
    assert_eq!(a, b);
    assert_ne!(a, seed_from(vec![vec![1, 2]]));
}

#[test]
fn a_tick_carries_its_amount_and_the_role_it_cites() {
    let role = [7u8; 39];
    assert_eq!(parse_tick(&tick_tag(3, None)), Some((3, None)));
    assert_eq!(
        parse_tick(&tick_tag(1, Some(&role))),
        Some((1, Some(&role[..])))
    );
    assert_eq!(parse_tick(&tick_tag(0, None)), None, "nothing taken");
    assert_eq!(parse_tick(&[1, 0, 0]), None);
    assert_eq!(parse_tick(&tick_tag(1, Some(&role[..5]))), None);
    assert_eq!(fair_share(true, Some(20), 3), 6);
    assert_eq!(fair_share(true, Some(2), 5), 1);
    assert_eq!(fair_share(false, Some(20), 3), 1);
    assert_eq!(fair_share(true, None, 3), 1);
}
