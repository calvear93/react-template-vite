---
status: done
---

# SectionNav marks the section gone to, not the one before it

## Goal

A click on an item of the index went to the right section, but the item before it ended up marked.

## Plan

- [x] Spec first: landing margin, long scroll, short last section, states that change, a section drawn again
- [x] `section-nav.hook.ts`: the reading starts where a section lands; the section gone to stays marked

## Decisions

- The cause: a section lands under what sticks to the top (its `scroll-margin`), but the observer looked from the very
  top, so the end of the section before, hidden behind the bar, was the first one "in sight" · the top of `rootMargin`
  now leaves out the `scroll-margin-top` of the sections and 1 px, and follows its changes
- A section gone to is released when the person scrolls 32 px away, not at `scrollend` or after 1 s · a nudge of the
  wheel marked another one, and a long smooth scroll outlived the second
- At the end of the scroll the last section is the marked one · a short one never reaches the top
- A `disabled` section is never the marked one · it has no link to mark
- Sections are found again when the elements with their ids are others · a section drawn another way left the index stuck

## Verification

- Gate: lint, stylelint, format, tsc, `test:dev --coverage` (3758 passed) and `build:dev` OK
- Manual, Edge on `/ui/flows`: 15 clicks on the items of `FormSections` (in order, backwards, skipping) at 1440, 900 and
  390 px, index at the side and on top: the one clicked is marked, stays marked after a nudge of the wheel, and its title
  is in sight; scrolling down and up marks each section up to the last. No console errors
