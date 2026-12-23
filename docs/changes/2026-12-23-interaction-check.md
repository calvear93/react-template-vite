---
status: done # planned | in-progress | done | dropped
---

# What a click costs, measured by a script

## Goal

Lighthouse measures the load. What happens when a person opens a dialog or folds the side bar
was measured by hand for each change of the kit. A script measures it on the production build,
so the figures can be taken again and held to a budget.

## Plan

- [x] `scripts/serve-dist.lib.mjs`: the server of `dist/` and the browser, out of `lighthouse.mjs`
- [x] `scripts/cdp.lib.mjs`: a page driven through the DevTools port
- [x] `scripts/interaction.mjs` and `pnpm perf:interaction`, with `--budget`
- [x] README

## Decisions

- The browser is driven through its DevTools port with what Node has (`fetch`, `WebSocket`) ·
  `puppeteer-core`, which Lighthouse brings but pnpm does not expose: declaring it rewrote the
  resolutions of half the lockfile
- An action is still when nothing that ends is moving anywhere in the page, three frames in a
  row · only inside what it shows: the way in of a menu is on its popup, around the list, and
  starts a frame after the list is there
- Outside the gate and the pipeline · a step of it: the figures are those of one machine
- A budget for all the cases, and its own where a case has a reason (the wait of a tooltip,
  the one layout of a fold)

## Verification

- Gate: `pnpm lint` clean; `pnpm stylelint` with the one warning it had (`DataTable.module.css`);
  `tsc --noEmit` clean; `pnpm build:dev` built; `pnpm test:dev --coverage --run` → 3,752 passed.
- `pnpm perf:interaction -- --budget`, headless Edge, medians of 5, ends with 0:

    | case    | shown ms | settled ms | longest frame ms |
    | ------- | -------- | ---------- | ---------------- |
    | dialog  | 5        | 411        | 7                |
    | menu    | 5        | 290        | 6                |
    | select  | 4        | 290        | 7                |
    | tooltip | 308      | 514        | 8                |
    | tab     | 6        | 212        | 12               |
    | fold    | 4        | 301        | 12               |
    | unfold  | 5        | 296        | 8                |

- With the budget of `settled` lowered to 100 ms: «Over budget: dialog, menu», ends with 1.
- `scripts/lighthouse.mjs --runs 1 --form desktop` after the move: performance 100, LCP 382 ms.

## Not included / assumptions

- Headless draws at 60 frames a second, with no screen: the figures are not those of a person's
  window, and are compared only with others taken the same way.
- Not measured: a page under load, a phone, Chrome (Edge was the one installed).
