---
status: done # planned | in-progress | done | dropped
---

# Forced colors keep each state, and the tour ring stays still

## Goal

With the forced colors of Windows several choices and focuses could not be told, the ring of a tutorial kept moving for who asks
for less motion, and two pieces failed on a hidden field or a disabled choice.

## Plan

- [x] `ColorPicker`, `IconPicker`, `ContextMenu`, `Chart`, `Switch`: each state has its forced color in its own rule
- [x] `Tour`: the still ring is said from the ring itself
- [x] `ContextMenu`: the arrows of a row of choices skip the disabled ones
- [x] `FilterBar`: the end is measured from the last field in sight of a group, not from a hidden one

- [x] `PeriodTimeline`: the date of its last mark does not widen the page of a phone

## Decisions

- The forced color goes inside the rule of each state · a query above them: the normal rule of the state comes later and wins
- A nested rule cannot name a pseudo-element through `&` · that is why the ring never stopped

## Verification

- `pnpm lint`, `pnpm stylelint`, `pnpm exec tsc --noEmit`, `pnpm build:dev`: no errors
- `pnpm test:dev --coverage --run`: 304 files, 3,992 tests
- Edge: with forced colors, what is chosen in `Switch`, `ColorPicker` and `IconPicker` and the bars of a chart are told apart; the ring
  is animated with full motion and still with less; no page of the catalog tried is wider than a phone of 390 px

## Not included / assumptions

- Forced colors were seen in the emulation of the browser, not in a Windows contrast theme
