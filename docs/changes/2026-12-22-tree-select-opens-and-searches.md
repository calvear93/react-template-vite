---
status: done # planned | in-progress | done | dropped
---

# TreeSelect opens, searches and checks what the person means

## Goal

A press on a chapter picked it instead of opening it; a chevron could open nothing; the search
led to the root and not to the match; checking under a search checked what it hid; and what was
loaded was asked for again each time. Each of those is fixed, in the kit.

## Plan

- [x] `Tree`: a parent is what can show something, `leavesOnly`, `source`, `startAt`
- [x] `TreeSelect`: `pickParents`, the keys of the search, its own open nodes, what was loaded kept
- [x] A wider popup under a narrow field (`minWidth` of `Popup`), a chevron as tall as its row
- [x] Specs, README, catalog, gate and browser

## Decisions

- One node: a press, Enter or Space on a parent opens it; only what holds nothing is picked ·
  agreed with the owner · `pickParents` gives the former behaviour, for units and areas.
  **Breaking** for a field whose value is a parent: add the prop
- `hasChildren` with no `loadChildren`, or whose load came empty, is a leaf · a chevron always
  opens something
- ↓ or Enter in the search focus the first match, and Enter again picks it · Enter never takes
  what is not marked, nor sends the form
- A search opens its own nodes; cleared, the tree is as it was
- Under a search a parent checks what is shown; its box goes by the whole tree, so it is in part
- A node opened at the bottom scrolls its children into sight, inside the popup only · a `Tree`
  in a page does not move it

## Verification

- Gate: stylelint and `build:dev` pass; 284 files and 3746 tests pass, 98.5 % of statements. Lint
  failed on one spec line; fixed, lint, tsc and the specs of the field pass
- Manual (Edge, `/ui`, light, dark and 390 px): a chapter opens with a press and with its chevron, the
  one that loads shows its children, in sight; search, Enter, Enter picks the match; cleared, the tree
  closes back; opened again, what was loaded and what was picked are there. No console errors.
  Checking under a search and the form that is not sent are covered by specs, not by hand
