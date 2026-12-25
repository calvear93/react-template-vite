---
status: done # planned | in-progress | done | dropped
---

# A search in the tutorials window

## Goal

With many tutorials, the window was a long column to read one by one. It is wider now, shows them in
two columns and has a search that is always in sight.

## Plan

- [x] `searchTutorials` (title and description, accents and order aside), marked with `Highlight`
- [x] `TutorialsWindow`: the search over the list, the only part that scrolls; cards in columns
- [x] `Dialog`: the size `xl` (880 px)
- [x] Specs, catalog, guide, gate and a real browser

## Decisions

- The search is there with any number of tutorials · the same window in every app · from six on
- It looks in the title and the description, not in the steps · a tutorial found by a text nobody sees in its
  card looks like a mistake
- While something is searched the list keeps the height it had · the window is centered, and would move under
  what is being typed
- On a touch screen the search does not take the focus · its keyboard would cover the tutorials
- The end of a tutorial offers the first of all the others, not of those the search left

## Verification

- Gate green: 3,936 tests, branches 94.94 %
- Edge, the catalog with 2, 8 and 30 tutorials: light, dark, more contrast, forced colors, reduced motion, large
  text, 390 px and a window 380 px high, and the keyboard alone, with no error in the console

## Not included / assumptions

- `tutorials.json` and the progress of each person do not change
