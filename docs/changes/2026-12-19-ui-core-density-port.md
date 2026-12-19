---
status: done # planned | in-progress | done | dropped
---

# A compact density for the whole kit, and a tooltip that reads on its own

## Goal

Someone who works all day on a dense screen (a grid, a long table) wants to see more of it. The
kit gets a **compact density** as a preference of the person, in Accessibility: less room around
and inside everything and shorter controls and rows, the text as it is. Every component follows
it, and the normal look does not change. The tooltip of a grid's row error, which ran out of its
bubble in one line, is fixed on the way. Ported by hand into this bilingual kit.

## Plan

- [x] Specs first: `theme.store.spec.ts` (setter, unknown value, pre-paint script vs store),
      `SettingsDialog.spec.tsx`
- [x] `theme.constants.ts` / `theme.store.ts` / `theme.hook.ts`: `ui.density`, `data-density`,
      `setDensity`; `public/ui-theme-init.js` writes it before the first paint
- [x] `AccessibilitySettings`: a «Screen» group with «Density» (Normal / Compact), texts in
      `i18n/es.ts` and `i18n/en.ts`
- [x] `styles/tokens/scale.css`: `--ui-space-6/10/14/28`, `--ui-size-row`, and the compact block
- [x] 90 literal paddings, margins and gaps of the CSS Modules → the space token of the same value
- [x] What is a size stops using a space token (radio, checkbox, alert, chip, tree, spinner, …)
- [x] Adornments from tokens: the clear of `ListPicker`, the close of `Toast` / `Alert`, the small
      `SegmentedControl`, the header of `AppShell`, the row of `SettingsDialog`, `Table` paddings
- [x] `EditableGrid`: the row is `--ui-size-row`
- [x] `Tooltip`: the bubble resets what it inherits, and is never wider than the viewport
- [x] Lib README and `.ai/skills/ui-core.md`

## Decisions

- Redefine the tokens on `:root[data-density='compact']`, not a prop per component · one switch
  for the whole page, and components need no rule of their own (as `data-motion` does)
- Only under `@media (pointer: fine)`, nested in the rule · under a finger every target keeps its
  44 px; nested, it stays after the defaults whatever orders the stylesheet
- `--ui-size-touch-min` is 32 px when compact · above the 24 px of WCAG 2.5.8, and the rows of
  checkboxes, switches and radios would otherwise stay as tall as before
- New tokens `--ui-space-6/10/14/28` instead of rounding literals to the scale · the normal look
  stays identical
- The compact medium control is 36 px, not 34 · a text control is its line plus its padding, and a
  button beside it must be as tall
- `--ui-shell-header` is the medium control plus `--ui-space-14` (56 px as before) · the header of
  the shell shrinks with the rest
- Left fixed on purpose: widths of panels, popups and the side bar, the days of `Calendar`, the
  face of `TimePicker`, `Stepper`, `Timeline`, `EventCalendar`

## Verification

- Gate: see the commit
- `/ui`, the 13 sections at 1440 px in Edge, normal density, before vs after: 7 sections with 0
  different pixels; the other 6 differ by at most 2 levels of a channel (one pixel by 12), the same
  difference two runs of the same code give (the translucent materials)
- Compact, the 13 sections: no sideways overflow, nothing clipped in a control, no target under
  24 px that was not already
