# 0196. One form for borrowing, two places to answer a follow, and the word Request

Status: **accepted** (2026-12-26; the owner's answers on #636)

## Context
The platform map found the same thing done in several ways: two forms for borrowing, three places to answer a follow request, and "request" for three different things.

## Decision
- **Borrowing has one form** (`features/borrow`), opened by an `sp:borrow` event from a thing or from a project's Commons tab. From a project it finds the thing first, can ask for several, asks whether they come back, and can go on to a fund for the delivery.
- **Follow requests are answered in Notifications and on your profile.** Settings says how many wait and links there. A request you have read can still be answered in Notifications.
- **Find channels on an empty Home opens Discover** (`sp:discover`), where you can join at once. Home then loads again.
- **Request** is what one person asks others for. It is never called help request where people can see it. Projects don't make requests. Borrowing says Borrow; asking a service keeps its words.
- The People page gets no link. The map's own address, the page on deleting an account, and a project's chat in two places stay.

## Consequences
- UI and two coordinator messages; no DNA hash changes, no reset.
- An integrity message in the project zome still says "help request". Changing it would be a reset, and the coordinator refuses first, so people don't see it.
- `tests/e2e/oddities.mjs` and `ui/tests/oneName.test.mjs` keep these.
