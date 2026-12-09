use std::collections::BTreeSet;

use crate::*;

fn batch(method: &str) -> BatchTerms<'_> {
    BatchTerms {
        item: "Veggie boxes",
        amount: 40,
        unit: "boxes",
        each: 1,
        method,
        goes_to: false,
    }
}

#[test]
fn a_plan_ticks_methods_once_each() {
    let m = |ids: &[&str]| ids.iter().map(|s| (*s).to_string()).collect::<Vec<_>>();
    assert_eq!(
        check_methods(&m(&["lottery", "deliver"]), true),
        Ok(vec![Rule::Lottery, Rule::Deliver])
    );
    assert!(check_methods(&[], false).is_err(), "at least one");
    assert!(check_methods(&m(&["lottery", "lottery"]), false).is_err());
    assert!(check_methods(&m(&["by_need"]), false).is_err());
    assert!(
        check_methods(&m(&["first_come"]), true).is_err(),
        "rotation needs a lottery"
    );
}

#[test]
fn a_batch_says_what_how_much_and_how() {
    assert_eq!(check_batch(&batch("lottery")), Ok(Some(Rule::Lottery)));
    assert_eq!(check_batch(&batch("")), Ok(None), "an undelivered arrival");
    assert!(check_batch(&BatchTerms {
        amount: 0,
        ..batch("lottery")
    })
    .is_err());
    assert!(check_batch(&BatchTerms {
        item: " ",
        ..batch("lottery")
    })
    .is_err());
    assert!(check_batch(&BatchTerms {
        unit: "",
        ..batch("lottery")
    })
    .is_err());
    assert!(
        check_batch(&batch("deliver")).is_err(),
        "delivery names a project"
    );
    let to = BatchTerms {
        goes_to: true,
        ..batch("deliver")
    };
    assert_eq!(check_batch(&to), Ok(Some(Rule::Deliver)));
    assert!(check_batch(&BatchTerms {
        goes_to: true,
        ..batch("lottery")
    })
    .is_err());
    assert!(!keeps_list(Rule::Commons) && !keeps_list(Rule::Deliver));
    assert!(keeps_list(Rule::Lottery));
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
fn a_tick_carries_its_amount_batch_and_role() {
    let role = [7u8; 39];
    let batch = [9u8; 39];
    let own_tag = tick_tag(3, &batch, None);
    let own = parse_tick(&own_tag).expect("own tick");
    assert_eq!((own.amount, own.batch, own.role), (3, &batch[..], None));
    let cited_tag = tick_tag(1, &batch, Some(&role));
    let cited = parse_tick(&cited_tag).expect("cited tick");
    assert_eq!(cited.role, Some(&role[..]));
    assert_eq!(
        parse_tick(&tick_tag(0, &batch, None)),
        None,
        "nothing taken"
    );
    assert_eq!(parse_tick(&[1, 0, 0]), None);
    assert_eq!(parse_tick(&tick_tag(1, &batch[..5], None)), None);
    assert_eq!(parse_tick(&tick_tag(1, &batch, Some(&role[..5]))), None);
    assert_eq!(fair_share(true, Some(20), 3), 6);
    assert_eq!(fair_share(true, Some(2), 5), 1);
    assert_eq!(fair_share(false, Some(20), 3), 1);
    assert_eq!(fair_share(true, None, 3), 1);
}

#[test]
fn each_person_gets_one_up_to_the_whole_batch() {
    let b = |each| BatchTerms {
        each,
        ..batch("first_come")
    };
    assert!(check_batch(&b(1)).is_ok());
    assert!(check_batch(&b(40)).is_ok());
    assert!(check_batch(&b(0)).is_err());
    assert!(check_batch(&b(41)).is_err());
}
