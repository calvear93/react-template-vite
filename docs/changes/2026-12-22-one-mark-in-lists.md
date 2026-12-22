---
status: done # planned | in-progress | done | dropped
---

# One mark in a list, where the person is

## Goal

A `MultiSelect` opened with the mouse drew the ring of the keys on an option nobody had gone to,
and kept it there while the pointer picked others; Enter took the one with the ring. Now a list
has a single mark: the keys and the pointer move the same one.

## Plan

- [x] `SearchSelect` and `MultiSelect` (`internal/listbox`), `CommandPalette`, `Combobox`, the
      suggestions of `EditableGrid`
- [x] Specs, README, gate and browser

## Decisions

- The pointer moves the mark, and it is a tint; the ring is of the keys · as in the lists of the
  system · hiding the ring only, which leaves Enter on an option that is not marked
- A press opens a `MultiSelect` with no mark, a `SearchSelect` on its value · Enter must not
  untick what nobody went to
- The mark stays on the last option when the pointer leaves · the arrows go on from there
- It follows `pointermove`, not `pointerenter` · a mouse at rest over a list that the arrows
  scroll must not take the mark
- Resting the pointer on the suggestions of a cell does not make Tab take one · Tab keeps what
  was typed unless the arrows walked the list
- Forced colors keep the outline for both · they do not paint the tint

## Verification

- Gate: lint, stylelint, tsc and `build:dev` with no errors; 284 files and 3729 tests pass, 98.5 %
  of statements
- Manual (Edge, `/ui`): `MultiSelect` in light, dark, high contrast and forced colors: no mark
  under a press, one on the option pressed, the ring back with an arrow and when Enter opens it.
  One mark too in `SearchSelect`, `Combobox`, `EditableGrid` and the palette, where the arrows
  scroll the list under a mouse at rest and keep it
