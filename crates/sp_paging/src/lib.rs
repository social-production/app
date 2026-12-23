//! Reading a chat a page at a time, newest first, back to its very first message (ADR 0171).
//! Coordinators only: no integrity zome uses this, so changing it changes no DNA hash.
//!
//! A chat lists its messages by links, and a link is written a moment after its message. The
//! links say which messages to fetch, but pages are cut by the messages' own times, so a page
//! only keeps what is newer than every message it didn't fetch. Nothing falls between pages.

/// A message's place in its chat: when it was written (microseconds), then its hash.
pub type Place<K> = (i64, K);

/// Messages in a page unless the caller asks for more or fewer.
pub const PAGE: usize = 200;
/// The most a caller can ask for (saving a copy reads big pages).
pub const PAGE_MOST: usize = 1_000;
/// A link is at most this much later than its message (microseconds): both are written in one
/// call.
const LINK_LATE: i64 = 10_000_000;

#[must_use]
pub fn size(asked: Option<u32>) -> usize {
    asked.map_or(PAGE, |n| (n as usize).clamp(1, PAGE_MOST))
}

/// Which linked messages to fetch, and the time of the newest one left out.
#[derive(Debug, PartialEq, Eq)]
pub struct Pick<K> {
    pub wanted: Vec<K>,
    pub rest: Option<i64>,
}

/// The `count` newest of `links` (time, target) that can be older than `before`, plus the few
/// just after it, whose messages may still be older.
#[must_use]
pub fn pick<K: Ord + Clone>(links: &[Place<K>], before: Option<i64>, count: usize) -> Pick<K> {
    let mut near: Vec<&Place<K>> = links
        .iter()
        .filter(|(at, _)| before.is_none_or(|b| *at <= b.saturating_add(LINK_LATE)))
        .collect();
    near.sort_by(|a, b| b.cmp(a));
    let late = before.map_or(0, |b| near.iter().take_while(|(at, _)| *at >= b).count());
    let (taken, left) = near.split_at(near.len().min(late.saturating_add(count)));
    Pick {
        wanted: taken.iter().map(|(_, k)| k.clone()).collect(),
        rest: left.first().map(|(at, _)| *at),
    }
}

/// One page, oldest first.
#[derive(Debug, PartialEq, Eq)]
pub struct Page<K, T> {
    pub items: Vec<(Place<K>, T)>,
    /// Ask for what comes before this next; `None` once the first message is reached.
    pub next: Option<Place<K>>,
}

/// Cut `found` to one page older than `before`. `None` when everything found is too close to
/// what was left out to tell their order: fetch more and try again.
#[must_use]
pub fn cut<K: Ord + Clone, T>(
    found: Vec<(Place<K>, T)>,
    before: Option<&Place<K>>,
    rest: Option<i64>,
    count: usize,
) -> Option<Page<K, T>> {
    let mut items: Vec<(Place<K>, T)> = found
        .into_iter()
        .filter(|(p, _)| before.is_none_or(|b| p < b) && rest.is_none_or(|r| p.0 > r))
        .collect();
    if items.is_empty() && rest.is_some() {
        return None;
    }
    items.sort_by(|a, b| a.0.cmp(&b.0));
    // A message can be listed by two links.
    items.dedup_by(|a, b| a.0 == b.0);
    let extra = items.len().saturating_sub(count);
    items.drain(..extra);
    let more = extra > 0 || rest.is_some();
    let next = items.first().filter(|_| more).map(|(p, _)| p.clone());
    Some(Page { items, next })
}

#[cfg(test)]
mod tests {
    use super::*;

    type Found = Vec<(Place<u32>, ())>;

    /// Read a whole chat page by page; `messages` are (message time, link time, id).
    fn all(messages: &[(i64, i64, u32)], count: usize) -> Vec<u32> {
        let links: Vec<Place<u32>> = messages.iter().map(|(_, l, k)| (*l, *k)).collect();
        let mut before: Option<Place<u32>> = None;
        let mut out: Vec<u32> = Vec::new();
        loop {
            let mut fetch = count;
            let page = loop {
                let p = pick(&links, before.map(|b| b.0), fetch);
                let found: Found = messages
                    .iter()
                    .filter(|(_, _, k)| p.wanted.contains(k))
                    .map(|(at, _, k)| ((*at, *k), ()))
                    .collect();
                if let Some(page) = cut(found, before.as_ref(), p.rest, count) {
                    break page;
                }
                fetch *= 2;
            };
            assert!(page.items.len() <= count, "no page is over its size");
            let ids: Vec<u32> = page.items.iter().map(|((_, k), ())| *k).collect();
            out.splice(0..0, ids);
            match page.next {
                Some(next) => before = Some(next),
                None => return out,
            }
        }
    }

    fn in_order(messages: &[(i64, i64, u32)]) -> Vec<u32> {
        let mut sorted: Vec<Place<u32>> = messages.iter().map(|(at, _, k)| (*at, *k)).collect();
        sorted.sort_unstable();
        sorted.into_iter().map(|(_, k)| k).collect()
    }

    #[test]
    fn every_message_comes_once_and_in_order() {
        let steady: Vec<(i64, i64, u32)> = (0..1_003)
            .map(|k| (i64::from(k) * 1_000, i64::from(k) * 1_000 + 5, k))
            .collect();
        for count in [1, 7, 200, 1_000, 2_000] {
            assert_eq!(all(&steady, count), in_order(&steady), "{count} a page");
        }
    }

    #[test]
    fn late_links_and_equal_times_lose_nothing() {
        // Links land out of order, up to two seconds late, and many share a time.
        let messy: Vec<(i64, i64, u32)> = (0..500_u32)
            .map(|k| {
                let at = i64::from(k / 5) * 300_000;
                (at, at + i64::from(k * 7_919 % 2_000) * 1_000, k)
            })
            .collect();
        for count in [1, 3, 50, 499] {
            assert_eq!(all(&messy, count), in_order(&messy), "{count} a page");
        }
    }

    #[test]
    fn a_message_listed_twice_shows_once() {
        let twice: Found = vec![((5, 1), ()), ((5, 1), ()), ((9, 2), ())];
        let page = cut(twice, None, None, 10).expect("a page");
        assert_eq!(page.items.len(), 2);
    }

    #[test]
    fn an_empty_chat_ends_at_once() {
        assert!(all(&[], 200).is_empty());
        assert_eq!(
            (size(None), size(Some(0)), size(Some(9_999))),
            (200, 1, 1_000)
        );
    }
}
