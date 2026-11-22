---
status: done # planned | in-progress | done | dropped
---

# A tab controls its panel only while that panel is there

## Goal

The fix the work template got the same day: `TabsPanel` renders only the panel of the selected tab,
but every `Tab` carried `aria-controls` with the id of its own panel, so the unselected tabs pointed
at ids that were not in the page.

## Plan

- [x] `Tab`: `aria-controls` only while it is selected
- [x] `Tabs.spec.tsx`: no unselected tab carries it

## Decisions

- `aria-controls` on the selected tab only, not a panel per tab · rendering only the selected panel
  keeps a heavy view from mounting before it is asked for · hidden panels for every tab

## Verification

- `Tabs.spec.tsx`: the new check failed before the fix and passes after.
- Gate: `pnpm lint`, `pnpm stylelint`, `tsc --noEmit` clean; `pnpm test:dev --coverage --run` →
  1,905 tests passed, coverage 99.74 % / 97.9 % / 100 % / 99.93 %; `pnpm build:dev` built.

## Not included / assumptions

- None.
