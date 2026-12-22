---
status: done # planned | in-progress | done | dropped
---

# Tab takes only a suggestion chosen with the arrows

## Goal

In the suggestions of an `EditableGrid` cell, walking the list with the arrows and then moving the
pointer over another option made Tab take the one under the pointer, which nobody had chosen. The
pointer now takes that choice back: Tab keeps what was typed.

## Decisions

- The pointer clears the choice of the arrows · one mark, and Tab takes it only when the arrows put
  it there · keeping the option of the arrows aside, which Tab would take without it being marked
- Enter and a press take the option marked, as before; another arrow makes Tab take it again

## Verification

- Spec first: arrows, pointer and Tab took the option under the pointer; now it does not. Arrows
  after the pointer still make Tab take theirs
- Gate: eslint, prettier and tsc pass; 284 files and 3748 tests pass
