# 0156: The commons page is public

Status: accepted (owner, 19 Dec 2026)

## Context

The commons (More › Commons, `/assets`) needed an account. Everything on it is public by
design (ADR 0136): holding bodies, the asset management projects' inventories, their funds and
requests. The owner wants people to see it before they sign up.

## Decision

- `/assets`, `/assets/bodies/<id>` and `/assets/guide` open to signed-out people
  (`AccountGate guests`). Signed out, the page has no Mine tab and no home-area notice; marking a
  holding body sends you to sign up.
- The gateway's guest reads (ADR 0052, `services/gateway/src/node/public.rs`) add the directory's
  `holding.list_holding` and `holding.get_holding`, and the project network's `assets.inventory`,
  `funds`, `fund_payments` and `requests`. Payment keys, loans of a person (`my_loans`) and every
  write stay refused.
- The same reads give guests a project's fund row on its Details tab and its Assets tab.

No integrity change: gateway and UI only.
