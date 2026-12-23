# 0176. Coming back to the app doesn't reload it

Status: accepted (2026-12-23, owner: "our app is constantly reloading"; they chose all three parts)

## Context
After a minute away the shell remounted the whole page, so a glance at another app cost you a
loading screen. The Home feed also emptied and loaded again when you returned to it after five
minutes, and a phone that had closed the app started from nothing.

## Decision
- **The page stays on screen and checks for itself.** Pages register a quiet check
  (`stores/returns.ts`): Home, channels, communities, profiles, projects, events, posts, threads and
  notifications. Messages already poll. Any other page is left alone, and loads again only after 30
  minutes away.
- **Cards never move while you read.** A feed loads again beside the one on screen
  (`feed/catchUp.svelte.ts`). If something was made since, a "New posts" button appears; tapping it
  puts the new feed on screen from the top. If not, the cards you see take their new counts in
  place. A post of your own shows at once.
- **The app opens on the last feed.** The Home feed's first cards are kept on the device
  (`stores/feedCopies.ts`, a week at most) and show before the connection is made. Signing out
  removes them, as it does project pages (ADR 0160). Reloading the page yourself asks for the
  newest posts, so there they come in without the button.

## Consequences
- "New" means made since the feed was loaded. A trending feed whose order changed with nothing new
  in it keeps the order you had until you open it afresh.
- Cards from the kept feed may show their photos a moment later.
- New comments on a profile appear the next time it opens; the button is about posts and projects.
- The kept feed includes events of your private communities, on your own device, like the project
  pages kept there.
