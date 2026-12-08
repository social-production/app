//! A Distribution plan's rule and its settings, checked by the project's integrity zome.

/// What is shared is short: "Veggie boxes", "Repaired bikes".
pub const ITEM_MAX: usize = 80;
/// The most of anything one hand-out shares.
pub const QUANTITY_MAX: u32 = 100_000;

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Rule {
    /// The list is served in the order people joined it, as far as each hand-out goes.
    FirstCome,
    /// When a hand-out starts, a shuffle seeded from every entry picks who gets one.
    Lottery,
    /// Everyone on the list when a hand-out starts gets the same share of it.
    EqualShares,
    /// Take what you need, on trust: no list.
    Commons,
}

impl Rule {
    pub const ALL: [Rule; 4] = [
        Rule::FirstCome,
        Rule::Lottery,
        Rule::EqualShares,
        Rule::Commons,
    ];

    #[must_use]
    pub fn id(self) -> &'static str {
        match self {
            Rule::FirstCome => "first_come",
            Rule::Lottery => "lottery",
            Rule::EqualShares => "equal_shares",
            Rule::Commons => "commons",
        }
    }

    #[must_use]
    pub fn parse(id: &str) -> Option<Rule> {
        Rule::ALL.into_iter().find(|r| r.id() == id)
    }
}

/// A plan's distribution settings (owner, 9 Dec). People join a standing interest list at
/// any time; each hand-out (an activity on a stage of the distribution plan) serves the list by
/// the rule, and whoever hands out ticks people off, which takes them off the list.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Terms<'a> {
    pub rule: &'a str,
    pub item: &'a str,
    /// How many each hand-out has (optional for equal shares, none for open commons).
    pub quantity: Option<u32>,
    /// A lottery draws whoever missed out at the last hand-out first.
    pub rotation: bool,
}

/// The settings each rule needs, and only those.
pub fn check_terms(t: &Terms<'_>) -> Result<Rule, String> {
    let rule = Rule::parse(t.rule).ok_or("unknown distribution rule")?;
    let item = t.item.trim();
    if item.is_empty() || item.chars().count() > ITEM_MAX {
        return Err(format!(
            "say what is shared, in up to {ITEM_MAX} characters"
        ));
    }
    if t.quantity.is_some_and(|q| q == 0 || q > QUANTITY_MAX) {
        return Err(format!("how many is 1 to {QUANTITY_MAX}"));
    }
    match rule {
        Rule::FirstCome | Rule::Lottery if t.quantity.is_none() => {
            Err("say how many each hand-out has".into())
        }
        Rule::Commons if t.quantity.is_some() => Err("open commons has no count".into()),
        Rule::Commons if t.rotation => Err("open commons has no rotation".into()),
        _ => Ok(rule),
    }
}

/// Whether the rule keeps an interest list (open commons doesn't).
#[must_use]
pub fn keeps_list(rule: Rule) -> bool {
    rule != Rule::Commons
}
