//! A post's words on its feed card: its first paragraph, and the link it ends with, which the
//! app shows as a card of what is shared (a fund with its bar, a project, another post).

use sp_core::project::{summary_of, SUMMARY_MAX};

/// The app's own pages a post can share (the UI's `quoteOf`).
const SHARED: [&str; 5] = [
    "/projects/",
    "/events/",
    "/help-requests/",
    "/threads/",
    "/posts/",
];

/// The link the text ends with, alone in its last paragraph.
fn shared_link(text: &str) -> Option<&str> {
    let (_, last) = text.trim().rsplit_once("\n\n")?;
    let link = last.trim();
    let one_word = !link.chars().any(char::is_whitespace);
    (one_word && SHARED.iter().any(|page| link.contains(page))).then_some(link)
}

/// The summary of a post: `summary_of` drops everything after the first paragraph, and with it
/// what the post shares.
fn post_summary(text: &str) -> String {
    let words = summary_of(text);
    let Some(link) = shared_link(text) else {
        return words;
    };
    let room = SUMMARY_MAX.saturating_sub(link.chars().count() + 2);
    if words.chars().count() <= room {
        return format!("{words}\n\n{link}");
    }
    let Some(kept) = room.checked_sub(1) else {
        return words;
    };
    let cut: String = words.chars().take(kept).collect();
    format!("{cut}…\n\n{link}")
}

/// What a card says of its space: a post's words and what it shares, else the first paragraph.
#[must_use]
pub fn card_summary(mode: &str, text: &str) -> String {
    if mode == "post" {
        post_summary(text)
    } else {
        summary_of(text)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const FUND: &str = "https://app.example/projects/uhCkk1?tab=assets&donate=uhCkk2";

    #[test]
    fn a_shared_fund_stays_on_the_card() {
        let text = format!("Chip in for the mulch!\n\n{FUND}");
        assert_eq!(post_summary(&text), text);
        let long = format!("Chip in!\n\nIt is for the hall garden.\n\n{FUND}");
        assert_eq!(post_summary(&long), format!("Chip in!\n\n{FUND}"));
    }

    #[test]
    fn other_posts_keep_their_first_paragraph() {
        assert_eq!(post_summary("One.\n\nTwo."), "One.");
        assert_eq!(post_summary("One.\n\nhttps://example.com/x"), "One.");
        assert_eq!(post_summary("See /projects/uhCkk1"), "See /projects/uhCkk1");
    }

    #[test]
    fn long_words_make_room_for_the_link() {
        let text = format!("{}\n\n{FUND}", "a".repeat(SUMMARY_MAX));
        let out = post_summary(&text);
        assert_eq!(out.chars().count(), SUMMARY_MAX);
        assert!(out.ends_with(FUND));
    }
}
