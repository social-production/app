//! Lending at a hand-out (ADR 0144) and the tick helper the distribution scenario shares.

use holochain::prelude::*;

use super::distribution::{agent, bikes, pass, view, GiveInput, ReturnInput};
use super::net::Net;

/// Node `i` ticks `agent` off at the hand-out `at` (batch, activity).
pub async fn tick(net: &Net, i: usize, at: &(ActionHash, ActionHash), agent: &AgentPubKey) -> bool {
    let input = GiveInput {
        batch: at.0.clone(),
        activity: at.1.clone(),
        agent: agent.clone(),
        amount: None,
    };
    net.try_call::<_, ActionHash>(i, "governance", "hand_over", input)
        .await
        .is_ok()
}

/// Bikes are lent two each: the desk's tick takes two by default, and taking them back puts them
/// in stock again while the borrower stays ticked off (ADR 0144).
pub async fn lent_and_returned(net: &Net, activity: &ActionHash) {
    let id: ActionHash = net.call(1, "governance", "propose", bikes()).await;
    net.settle().await;
    pass(net, &id).await;
    let _: ActionHash = net.call(1, "governance", "claim_share", id.clone()).await;
    net.settle().await;
    let at = (id.clone(), activity.clone());
    assert!(
        tick(net, 0, &at, &agent(net, 1)).await,
        "the desk lends them"
    );
    net.settle().await;
    let lent = view(net, 1, &id).await;
    assert_eq!((lent.each, lent.in_stock), (2, 2));
    assert_eq!(lent.ticks[0].amount, 2, "two each by default");
    let back = ReturnInput {
        activity: activity.clone(),
        tick: lent.ticks[0].tick.clone(),
    };
    let not_desk = net
        .try_call::<_, ActionHash>(2, "governance", "take_back", back_of(&back))
        .await;
    assert!(not_desk.is_err(), "only the desk takes things back");
    let _: ActionHash = net.call(0, "governance", "take_back", back).await;
    net.settle().await;
    let returned = view(net, 2, &id).await;
    assert_eq!(returned.in_stock, 4, "back in stock");
    assert!(returned.ticks[0].returned);
    assert_eq!(returned.received, vec![agent(net, 1)], "still ticked off");
}

fn back_of(r: &ReturnInput) -> ReturnInput {
    ReturnInput {
        activity: r.activity.clone(),
        tick: r.tick.clone(),
    }
}
