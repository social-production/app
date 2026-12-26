//! Tests for a card hidden after enough child abuse reports (`cards::cover`).

use super::{cover, moderation_of, ModerationView, ReportView, COVERED};
use crate::index::tests::card;

/// ADR 0184: a card hidden after enough child abuse reports has no words, pictures or place left.
#[test]
fn a_covered_card_says_only_that() {
    let state = |state: &str, reason: &str| {
        moderation_of(Some(ModerationView {
            state: state.into(),
            report: Some(ReportView {
                reason: reason.into(),
            }),
        }))
    };
    assert_eq!(state("hidden", "child-abuse").as_deref(), Some(COVERED));
    assert_eq!(state("hidden", "serious-harm").as_deref(), Some("hidden"));
    assert_eq!(
        state("under_review", "child-abuse").as_deref(),
        Some("under_review")
    );
    assert_eq!(moderation_of(None), None);
    let mut shown = card("x", 0, 1);
    shown.title = "A placeholder".into();
    shown.latest_update = Some("words".into());
    let mut hidden = shown.clone();
    cover(&mut shown);
    assert_eq!(shown.title, "A placeholder", "only a covered one");
    hidden.moderation = Some(COVERED.into());
    cover(&mut hidden);
    assert!(hidden.title.is_empty() && hidden.summary.is_empty());
    assert!(hidden.latest_update.is_none() && hidden.place.is_none());
    assert_eq!(hidden.creator, shown.creator);
}
