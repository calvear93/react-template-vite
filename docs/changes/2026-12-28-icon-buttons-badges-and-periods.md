---
status: done # planned | in-progress | done | dropped
---

# Icon buttons, badge lists, the period of a list and the detail of a card

## Goal

Apps built on the kit wrote these by themselves: the action of a row as its icon, a red that waits until it is needed, a row of tags
with a limit, the period of a list whose day is the one of the server, and the data a card cuts.

## Plan

- [x] `IconButton`, `BadgeList`, `PeriodFilter`, with their specs and examples
- [x] `Button variant='ghost-destructive'`, used by the bins of `EditableGrid`
- [x] `Tooltip`: `anchor` and `copy`; `TileCard`: `detail` and `copy`
- [x] `DateRangePicker onSettle`; `FilterBar` gives the period two columns
- [x] README and the `ui-core` skill

## Decisions

- `Button iconOnly` keeps the `title` of the browser · changing it would change every icon button already in use
- The red is the one of the status `danger` · new tokens: the red of the kit is already vivid
- `onSettle` tells a whole period or none · `onValueChange` also says '' for one half typed, and a list would be read again without it
- `whenEmpty` is shown and never sent · tomorrow the period for none is another one
- The hint of a card hangs from the card and only the ones with `anchor` or `copy` wait for the pointer · along a row of controls the
  others still follow it at once

## Verification

- `pnpm lint`, `pnpm stylelint`, `pnpm exec tsc --noEmit`, `pnpm build:dev`: no errors
- `pnpm test:dev --coverage --run`: 304 files, 3,992 tests
- Edge: the examples in light, dark, pure black, more contrast, forced colors, less motion, compact, Spanish and a phone, with nothing in
  the console; a period typed, erased key by key and left empty in both languages; the detail of a card reached and copied

## Not included / assumptions

- The settings button of the layout is the first `IconButton` of the app; the other icon buttons stay as they were
