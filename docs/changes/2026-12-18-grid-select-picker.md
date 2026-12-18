---
status: done # planned | in-progress | done | dropped
---

# The open list of a grid's option column looks like the kit's Select

## Goal

A column of options in EditableGrid opened the system's list, while Select opens a list drawn by
the kit. Both are the same native `<select>`: the cell gets the kit's picker styles, so the grid
looks like the rest of the kit, with no JavaScript added.

## Plan

- [x] Specs first: `EditableGrid.spec.tsx` (a key or a press in an option of the open list is not
      the grid's; closed, Enter moves down)
- [x] The `appearance: base-select` block of `Select.module.css` moves to
      `internal/select-picker/select-picker.module.css` (`select.picker`); Select and the grid cell
      carry it
- [x] `use-grid-events.hook.ts`: `controlOf` / `rowOf` ignore a target inside an `option` or
      `optgroup`
- [x] Gate, and a check in a real browser on `/ui`

## Decisions

- One stylesheet for the picker, shared by Select and the grid cell · the two lists stay identical
  · a copy in `EditableGrid.module.css`, or the cell rendered with `Select` (its control classes
  fight the cell's)
- Keep the native `<select>` · its keyboard, the mobile picker, no JS · `ListPicker` (a button, a
  popup and state of its own per cell)
- Options are normal weight unless chosen · a cell marked in error (bold) no longer bolds its list

## Verification

- Gate: `pnpm lint && pnpm stylelint && pnpm exec tsc --noEmit && pnpm build:dev && pnpm test:dev --coverage --run`
  → lint and stylelint clean · tsc clean · build ok · 255 files, 3722 tests passed, coverage
  98.5 / 95.71 / 98.15 / 99.17
- Manual: Edge on `/ui/grid` and `/ui/fields`: the cell is `appearance: base-select` and its open
  list matches the Select's (option padding 8px 12px, radius 8px); ↓ ↓ Enter in the open list
  chooses, closes it, keeps the focus and adds no row; Escape closes it; closed, Enter moves down
  one row; a click on an option marks no range; no console errors

## Not included / assumptions

- A browser without `appearance: base-select` (Firefox, Safari today) keeps the system's list, as
  Select does
- The list opens on the side with more room (the browser's `position-try-order: most-block-size`),
  upwards in the lower half of the page: the same as Select
