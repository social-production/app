//! What people must have to take part in an activity (ADR 0170): gear, training or a licence
//! its organiser asks for. People tick that they have it before they take a role.

use sp_core::limits::{optional_text_ok, text_ok};

/// What an organiser can pick; the app names each in the reader's language.
pub const NEEDS: [&str; 7] = [
    "boots", "gloves", "hard-hat", "eyes", "ticket", "training", "adults",
];
/// The need that names a licence.
pub const TICKET: &str = "ticket";
pub const TICKET_MAX: usize = 100;
pub const OTHER_MAX: usize = 300;
/// The byte that ends an assignment's tag: the person ticked the safety steps.
pub const TICKED: u8 = 1;

pub fn check_safety(needs: &[String], ticket: &str, other: &str) -> Result<(), String> {
    for (i, need) in needs.iter().enumerate() {
        if !NEEDS.contains(&need.as_str()) || needs[..i].contains(need) {
            return Err("a safety step is one of the known ones, once".into());
        }
    }
    let asks_ticket = needs.iter().any(|n| n == TICKET);
    if asks_ticket && !text_ok(ticket, TICKET_MAX) {
        return Err(format!("name the licence in 1–{TICKET_MAX} characters"));
    }
    if !asks_ticket && !ticket.is_empty() {
        return Err("only a licence step names a licence".into());
    }
    if !optional_text_ok(other, OTHER_MAX) {
        return Err(format!(
            "other safety steps are at most {OTHER_MAX} characters"
        ));
    }
    if needs.is_empty() && other.trim().is_empty() {
        return Err("safety steps name at least one thing".into());
    }
    Ok(())
}

/// An assignment's tag after its role byte, as `(membership, ticked)`: 39 bytes, then
/// `TICKED` when the activity has safety steps.
#[must_use]
pub fn split_ticked(rest: &[u8]) -> (&[u8], bool) {
    match rest.split_last() {
        Some((&TICKED, membership)) if rest.len() == 40 => (membership, true),
        _ => (rest, false),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn needs(list: &[&str]) -> Vec<String> {
        list.iter().map(ToString::to_string).collect()
    }

    #[test]
    fn safety_steps_name_something_known() {
        assert_eq!(
            check_safety(&needs(&["boots", "ticket"]), "White card", ""),
            Ok(())
        );
        assert_eq!(check_safety(&[], "", "Long sleeves"), Ok(()));
        for (list, ticket, other) in [
            (vec![], "", " "),
            (vec!["cape"], "", ""),
            (vec!["boots", "boots"], "", ""),
            (vec!["ticket"], "", ""),
            (vec!["boots"], "White card", ""),
        ] {
            assert!(check_safety(&needs(&list), ticket, other).is_err());
        }
        assert!(check_safety(&[], "", &"x".repeat(OTHER_MAX + 1)).is_err());
    }

    #[test]
    fn a_tick_is_the_last_of_forty_bytes() {
        let member = [1_u8; 39];
        assert_eq!(split_ticked(&member), (&member[..], false));
        let ticked = [&member[..], &[TICKED]].concat();
        assert_eq!(split_ticked(&ticked), (&member[..], true));
        let other = [&member[..], &[9]].concat();
        assert_eq!(split_ticked(&other), (&other[..], false));
    }
}
