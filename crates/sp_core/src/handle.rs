//! Names. [`check_username`] is a person's name (ADR 0153): a real name if they like, in any
//! alphabet, with single spaces. [`check_handle`] is web's stricter rule
//! (web/src/lib/utils/handles.ts), kept for channel and community names, which become links.
//! On a P2P network names aren't unique; the key tag tells two people apart.

use unicode_properties::{GeneralCategoryGroup, UnicodeGeneralCategory};

pub const USERNAME_MIN: usize = 2;
pub const USERNAME_MAX: usize = 32;
/// The marks a name may use between its words, besides one space: "Mary-Jane", "O'Brien",
/// "J. Smith" (a phone's curly apostrophe too).
pub const USERNAME_MARKS: [char; 5] = ['-', '_', '\'', '’', '.'];

pub const USERNAME_RULE: &str = "Use 2–32 characters: letters in any alphabet, numbers, single spaces, and - _ ' . between words. Start and end with a letter or number.";

fn group(c: char) -> GeneralCategoryGroup {
    c.general_category_group()
}

fn wordlike(c: char) -> bool {
    matches!(
        group(c),
        GeneralCategoryGroup::Letter | GeneralCategoryGroup::Mark | GeneralCategoryGroup::Number
    )
}

/// `Err` holds what is wrong, in the words the app shows.
pub fn check_username(name: &str) -> Result<(), String> {
    if name.is_empty() {
        return Err("Username is required".into());
    }
    if name.starts_with(char::is_whitespace) || name.ends_with(char::is_whitespace) {
        return Err("Username can't start or end with a space".into());
    }
    let len = name.chars().count();
    if !(USERNAME_MIN..=USERNAME_MAX).contains(&len) {
        return Err(format!(
            "Username must be {USERNAME_MIN}–{USERNAME_MAX} characters"
        ));
    }
    let chars: Vec<char> = name.chars().collect();
    let first = chars[0];
    let last = chars[len - 1];
    let starts_ok = matches!(
        group(first),
        GeneralCategoryGroup::Letter | GeneralCategoryGroup::Number
    );
    let allowed = chars
        .iter()
        .all(|&c| c == ' ' || USERNAME_MARKS.contains(&c) || wordlike(c));
    let separator = |c: char| c == ' ' || USERNAME_MARKS.contains(&c);
    // One space between words; a mark may be followed by a space ("J. Smith") but not by
    // another mark or a second space.
    let runs_ok = chars.windows(2).all(|w| match (w[0], w[1]) {
        (' ', b) => !separator(b),
        (a, b) => !(USERNAME_MARKS.contains(&a) && USERNAME_MARKS.contains(&b)),
    });
    if starts_ok && wordlike(last) && allowed && runs_ok {
        Ok(())
    } else {
        Err(USERNAME_RULE.into())
    }
}

pub const HANDLE_MIN: usize = 3;
pub const HANDLE_MAX: usize = 32;

/// `Err` holds web's wording for what is wrong.
pub fn check_handle(handle: &str) -> Result<(), String> {
    if handle.is_empty() {
        return Err("Username is required".into());
    }
    if handle.chars().any(char::is_whitespace) {
        return Err("Username cannot contain spaces".into());
    }
    let len = handle.chars().count();
    if !(HANDLE_MIN..=HANDLE_MAX).contains(&len) {
        return Err(format!(
            "Username must be {HANDLE_MIN}–{HANDLE_MAX} characters"
        ));
    }
    // letters/numbers in runs, joined by single '-' or '_'
    let runs_ok = handle
        .split(['-', '_'])
        .all(|run| !run.is_empty() && run.chars().all(|c| c.is_ascii_alphanumeric()));
    if runs_ok {
        Ok(())
    } else {
        Err("Use 3–32 characters: letters, numbers, hyphens, or underscores. No spaces, and no leading, trailing, or repeated separators.".into())
    }
}

#[cfg(test)]
mod tests {
    use super::{check_handle, check_username};

    #[test]
    fn real_names_in_any_alphabet() {
        for ok in [
            "Ann",
            "Ann Tester",
            "Mary-Jane O'Brien",
            "J. Smith",
            "D’Souza",
            "big_bird",
            "José Núñez",
            "Анна Иванова",
            "李明",
            "محمد علي",
            "कृष्ण",
            "สมชาย",
            "Ζωή",
            "ann2",
            "Ἀλέξανδρος",
            "Nguyễn Văn An",
            "김민준",
        ] {
            assert_eq!(check_username(ok), Ok(()), "{ok}");
        }
        for bad in [
            "",
            "A",
            " Ann",
            "Ann ",
            "Ann  Tester",
            "-Ann",
            "Ann-",
            "Ann.",
            "a--b",
            "a. -b",
            "Ann\u{200B}Tester",
            "Ann\u{202E}",
            "Ann\tTester",
            "Ann@home",
            "Ann 😀",
            "Ann/Bob",
            "Ann . B",
            &"x".repeat(33),
        ] {
            assert!(check_username(bad).is_err(), "{bad:?}");
        }
    }

    #[test]
    fn web_rules() {
        for ok in ["Ann", "btstrp1", "big_bird", "the-best-damn", "a1b"] {
            assert_eq!(check_handle(ok), Ok(()), "{ok}");
        }
        for bad in [
            "",
            "ab",
            "Ann Tester",
            "-ann",
            "ann_",
            "a--b",
            "a_-b",
            "añn",
            &"x".repeat(33),
        ] {
            assert!(check_handle(bad).is_err(), "{bad}");
        }
    }
}
