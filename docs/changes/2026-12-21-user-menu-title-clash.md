---
status: done # planned | in-progress | done | dropped
---

# The user menu never meets the title of the header

## Goal

Between 901 and 1279 px the title at the center of `AppShell` met the name of the user, and from 601 px it was cut
to make room for it.

## Plan

- [x] `UserMenu.module.css`: up to 1279 px only the avatar shows (the texts still name the button); above, the
      texts take at most 160 px and a long name or role ends in «…»
- [x] `AppShell.tsx`: the example of `subtitle` no longer repeats the brand, which the logo says

## Decisions

- A breakpoint, not a measure of both boxes · it is the rule the kit already had at 600 px, only wider · a
  container query would need the header to know the width of its utilities

## Verification

- Gate: lint, stylelint, `tsc`, `build:dev` and `test:dev --coverage` (3724 passed) OK
- Manual: the shell example of the UI catalog in Edge, its user menu placed in the header; from 601 to
  1440 px the title never meets it
