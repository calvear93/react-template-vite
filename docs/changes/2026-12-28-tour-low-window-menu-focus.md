---
status: done # planned | in-progress | done | dropped
---

# The card of a tour in a low window, and the focus of a menu's choices

## Goal

With a high zoom or a low window the way on of a tour ended out of the screen; a step with a side that does not exist, as a typo in a
JSON file, broke the tour. And the choices in a row of a context menu showed the focus of the keyboard only as the mouse does.

## Plan

- [x] `Tour`: the text of the card scrolls, with the arrows too, from its top in each step; its buttons stay in sight
- [x] An unknown side counts as none, and `tutorialProblems` tells it
- [x] `ContextMenu`: those choices have the focus ring of the kit

## Decisions

- The text scrolls, not the card · the arrow of the card is drawn out of its box
- The arrows, not another stop of the Tab · most cards do not scroll, and their first stop is the way on
- The ring goes out of the square · the chosen one already has one inside, and both are told apart

## Verification

- `pnpm lint`, `pnpm stylelint`, `pnpm exec tsc --noEmit`, `pnpm build:dev`: no errors
- `pnpm test:dev --coverage --run`: 304 files, 4,008 tests
- Edge, former and new code: at 320 × 256 px «Next» was out of the window and now is in it; an unknown side broke the tour and now does
  not; the outline of the focus was transparent and now has its color, in light, dark and forced colors
