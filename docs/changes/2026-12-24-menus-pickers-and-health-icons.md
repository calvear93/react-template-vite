---
status: done # planned | in-progress | done | dropped
---

# Context menu, color and icon pickers, health icons

## Goal

A person can right-click for the actions of something, and give it a color or an icon of the kit,
which now has icons for health. A menu can show more of itself without closing, and the settings
can open on the option that was searched.

## Plan

- [x] 55 more icons in the registry (70 → 125): health first, and the general ones an app asks for
- [x] `showContextMenu()` with its host in `UiProvider`
- [x] `ColorPicker` and `IconPicker`, their logic in models without React
- [x] `DropdownMenuItem keepsOpen`, `leading` in the actions of `CommandPalette`
- [x] `SettingsDialog`: `target`, sections that add to those of the kit, each category from its top
- [x] Catalogue, README and the `ui-core` skill

## Decisions

- Only 55 icons · the ~200 of the source: every page that draws an icon ships the whole registry
- An icon already there under a plainer alias is not added again (`health`, `document`, `location`,
  `clipboard`)
- `showContextMenu()` is callable from any handler, as `toast()` is · a component around each
  target: one more element per row of a list
- `EditableGrid` keeps its own menu: it is tied to the selection of its cells
- The pickers are not form fields (no `name`): what they choose is kept by the app at once
- `target` is the name of the option as it is read · an id per row: nothing to keep in step

## Verification

- Gate: `pnpm lint` and `pnpm stylelint` clean but for a warning `DataTable.module.css` already had, `tsc --noEmit` clean;
  `pnpm test:dev --coverage --run` → 3,858 passed; `pnpm build:dev` built.
- Edge, the built catalogue, 25 checks: the menu at the pointer and by the keyboard, Escape and the
  focus back; a colour dragged, by keys and by its code; an icon searched, the arrows by row; the
  settings on the option asked for, with and without motion; light at 1440 and dark at 390 without
  overflow; no error in the console.

## Not included / assumptions

- Avatars by role, and pickers folded in a field: `Popover` does it.
- The names of the icons are in English and Spanish, the languages of the kit: another reads them in
  English.
