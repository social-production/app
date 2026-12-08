//! A Distribution plan's rule and its settings, checked by the project's integrity zome.

/// What is shared is short: "Veggie boxes", "Repaired bikes".
pub const ITEM_MAX: usize = 80;
/// The most of anything one plan shares out.
pub const QUANTITY_MAX: u32 = 100_000;

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Rule {
    /// Claims are filled in order until it runs out.
    FirstCome,
    /// Claims until `closes`; at `draw`, a shuffle seeded from every claim picks who gets one.
    Lottery,
    /// Everyone who claims before `closes` gets the same share.
    EqualShares,
    /// Take what you need, on trust: no claims.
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

/// A plan's distribution settings; times are microseconds since the epoch.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Terms<'a> {
    pub rule: &'a str,
    pub item: &'a str,
    pub quantity: Option<u32>,
    pub closes: Option<i64>,
    pub draw: Option<i64>,
    /// Whoever missed out last time goes first (not for open commons).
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
        Rule::FirstCome if t.quantity.is_none() => Err("first come needs how many".into()),
        Rule::FirstCome if t.closes.is_some() || t.draw.is_some() => {
            Err("first come has no closing date or draw".into())
        }
        Rule::Lottery => match (t.quantity, t.closes, t.draw) {
            (Some(_), Some(c), Some(d)) if c <= d => Ok(rule),
            (Some(_), Some(_), Some(_)) => Err("the draw comes after entries close".into()),
            _ => Err("a lottery needs how many, when entries close and the draw".into()),
        },
        Rule::EqualShares if t.closes.is_none() => Err("equal shares needs a cut-off".into()),
        Rule::EqualShares if t.draw.is_some() => Err("equal shares has no draw".into()),
        Rule::Commons if t.quantity.is_some() || t.closes.is_some() || t.draw.is_some() => {
            Err("open commons has no count, cut-off or draw".into())
        }
        Rule::Commons if t.rotation => Err("open commons has no rotation".into()),
        _ => Ok(rule),
    }
}

/// Whether a claim made at `at` counts: before the cut-off, and never for open commons.
#[must_use]
pub fn claim_open(rule: Rule, closes: Option<i64>, at: i64) -> bool {
    match rule {
        Rule::Commons => false,
        Rule::FirstCome => true,
        Rule::Lottery | Rule::EqualShares => closes.is_some_and(|c| at <= c),
    }
}

/// Whether a claim can be withdrawn at `at`: a lottery's entries and an equal share's
/// signals are fixed once they close, so the draw and the shares can't be changed after.
#[must_use]
pub fn withdraw_open(rule: Rule, closes: Option<i64>, at: i64) -> bool {
    claim_open(rule, closes, at)
}
