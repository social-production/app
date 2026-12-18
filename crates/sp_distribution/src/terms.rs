//! A Distribution plan's methods and a produced batch's details, checked by the project's
//! integrity zome (owner, 9 Dec: the plan names only the ways a project may share; each batch
//! registered during Activity picks one of them).

/// What a batch is: "Veggie boxes", "Repaired bikes".
pub const ITEM_MAX: usize = 80;
/// "boxes", "kg", "jars".
pub const UNIT_MAX: usize = 20;
/// The most of anything one batch holds.
pub const QUANTITY_MAX: u32 = 100_000;

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Rule {
    /// The batch's list is served in the order people joined it.
    FirstCome,
    /// When a hand-out starts, a shuffle seeded from every entry picks who gets one.
    Lottery,
    /// Everyone on the batch's list when a hand-out starts gets the same share of it.
    EqualShares,
    /// Take what you need, on trust: no list.
    Commons,
    /// The batch goes to another project (a warehouse), which shares it by its own methods.
    Deliver,
}

impl Rule {
    pub const ALL: [Rule; 5] = [
        Rule::FirstCome,
        Rule::Lottery,
        Rule::EqualShares,
        Rule::Commons,
        Rule::Deliver,
    ];

    #[must_use]
    pub fn id(self) -> &'static str {
        match self {
            Rule::FirstCome => "first_come",
            Rule::Lottery => "lottery",
            Rule::EqualShares => "equal_shares",
            Rule::Commons => "commons",
            Rule::Deliver => "deliver",
        }
    }

    #[must_use]
    pub fn parse(id: &str) -> Option<Rule> {
        Rule::ALL.into_iter().find(|r| r.id() == id)
    }
}

/// A plan's distribution settings: every method the project may use (at least one, no
/// repeats), and whether a lottery draws whoever missed out last time first.
pub fn check_methods(methods: &[String], rotation: bool) -> Result<Vec<Rule>, String> {
    if methods.is_empty() {
        return Err("tick at least one way to share".into());
    }
    let mut rules = Vec::new();
    for m in methods {
        let rule = Rule::parse(m).ok_or("unknown distribution method")?;
        if rules.contains(&rule) {
            return Err("each method once".into());
        }
        rules.push(rule);
    }
    if rotation && !rules.contains(&Rule::Lottery) {
        return Err("rotation goes with a lottery".into());
    }
    Ok(rules)
}

/// A produced batch, as registered (and voted on) during Activity.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct BatchTerms<'a> {
    pub item: &'a str,
    pub amount: u32,
    pub unit: &'a str,
    /// How much each person gets: 1 to the amount (owner, 9 Dec: one by default).
    pub each: u32,
    /// One of `Rule`'s ids; empty on a delivery that hasn't arrived yet (the receiving
    /// project picks its method when it does).
    pub method: &'a str,
    /// Delivered batches name the project they go to.
    pub goes_to: bool,
}

/// A batch says what, how much, and how it's shared; a delivery names where it goes.
pub fn check_batch(b: &BatchTerms<'_>) -> Result<Option<Rule>, String> {
    let item = b.item.trim();
    if item.is_empty() || item.chars().count() > ITEM_MAX {
        return Err(format!("say what was made, in up to {ITEM_MAX} characters"));
    }
    if b.amount == 0 || b.amount > QUANTITY_MAX {
        return Err(format!("the amount is 1 to {QUANTITY_MAX}"));
    }
    let unit = b.unit.trim();
    if unit.is_empty() || unit.chars().count() > UNIT_MAX {
        return Err(format!("give a unit, in up to {UNIT_MAX} characters"));
    }
    if b.each == 0 || b.each > b.amount {
        return Err("each person gets 1 up to the whole amount".into());
    }
    if b.method.is_empty() {
        return Ok(None);
    }
    let rule = Rule::parse(b.method).ok_or("unknown distribution method")?;
    if (rule == Rule::Deliver) != b.goes_to {
        return Err("a delivery names the project it goes to, and only a delivery".into());
    }
    Ok(Some(rule))
}

/// Whether the rule keeps an interest list (open commons and deliveries don't).
#[must_use]
pub fn keeps_list(rule: Rule) -> bool {
    !matches!(rule, Rule::Commons | Rule::Deliver)
}
