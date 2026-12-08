//! A Distribution plan's rule and its settings, checked by the project's integrity zome.

/// What is shared is short: "Veggie boxes", "Repaired bikes".
pub const ITEM_MAX: usize = 80;
/// The most of anything one plan shares out.
pub const QUANTITY_MAX: u32 = 100_000;
/// Entries close and the draw happen within a year of the activity starting (in minutes).
pub const AFTER_MAX: u32 = 366 * 24 * 60;
const MINUTE: i64 = 60_000_000;

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Rule {
    /// Claims are filled in order until it runs out.
    FirstCome,
    /// Claims until entries close; at the draw, a shuffle seeded from every claim picks who gets one.
    Lottery,
    /// Everyone who claims before the cut-off gets the same share.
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

/// A plan's distribution settings. Nothing is shared until the plan's activity starts (the
/// project moves to its Activity phase citing the plan), so the cut-off and the draw are
/// minutes after that start, not dates: the plan is agreed before anyone knows when.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Terms<'a> {
    pub rule: &'a str,
    pub item: &'a str,
    pub quantity: Option<u32>,
    /// Entries close (lottery) or the cut-off (equal shares), in minutes after the start.
    pub closes_after: Option<u32>,
    /// The lottery's draw, in minutes after the start.
    pub draw_after: Option<u32>,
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
    if [t.closes_after, t.draw_after]
        .iter()
        .flatten()
        .any(|&m| m == 0 || m > AFTER_MAX)
    {
        return Err("closing and the draw come within a year of the activity starting".into());
    }
    let (closes, draw) = (t.closes_after, t.draw_after);
    match rule {
        Rule::FirstCome if t.quantity.is_none() => Err("first come needs how many".into()),
        Rule::FirstCome if closes.is_some() || draw.is_some() => {
            Err("first come has no closing date or draw".into())
        }
        Rule::Lottery => match (t.quantity, closes, draw) {
            (Some(_), Some(c), Some(d)) if c <= d => Ok(rule),
            (Some(_), Some(_), Some(_)) => Err("the draw comes after entries close".into()),
            _ => Err("a lottery needs how many, when entries close and the draw".into()),
        },
        Rule::EqualShares if closes.is_none() => Err("equal shares needs a cut-off".into()),
        Rule::EqualShares if draw.is_some() => Err("equal shares has no draw".into()),
        Rule::Commons if t.quantity.is_some() || closes.is_some() || draw.is_some() => {
            Err("open commons has no count, cut-off or draw".into())
        }
        Rule::Commons if t.rotation => Err("open commons has no rotation".into()),
        _ => Ok(rule),
    }
}

/// The time (microseconds) `after` minutes past the activity's `start`.
#[must_use]
pub fn after(start: i64, after: Option<u32>) -> Option<i64> {
    after.map(|m| start.saturating_add(i64::from(m) * MINUTE))
}

/// Whether a claim made at `at` counts: once the activity has started, before the cut-off,
/// and never for open commons.
#[must_use]
pub fn claim_open(rule: Rule, start: i64, closes: Option<i64>, at: i64) -> bool {
    at >= start
        && match rule {
            Rule::Commons => false,
            Rule::FirstCome => true,
            Rule::Lottery | Rule::EqualShares => closes.is_some_and(|c| at <= c),
        }
}

/// Whether a claim can be withdrawn at `at`: a lottery's entries and an equal share's
/// signals are fixed once they close, so the draw and the shares can't be changed after.
#[must_use]
pub fn withdraw_open(rule: Rule, start: i64, closes: Option<i64>, at: i64) -> bool {
    claim_open(rule, start, closes, at)
}
