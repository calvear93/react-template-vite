---
status: done # planned | in-progress | done | dropped
---

# A gallery for the UI catalog, by what a person does

## Goal

The catalog still had the structure of the scaffold it came from: a shell of its own with
thirteen sections in the menu and a pile of cards. It gets a personality of its own: a gallery at
`/ui`, eleven families named by intention, open pages with an index at their side, and a search.

## Plan

- [x] `catalog.families.ts`: the families and the titles of their examples, known without loading them
- [x] The page inside `AppLayout`; gallery, family view, search, `Example` without a card
- [x] Every example moved to its family, its specs with it
- [x] Skill updated
- [x] Gate and browser

## Decisions

- The catalog is one more page of the app · it is told apart by its gallery, not by a second menu ·
  a shell of its own
- An example is its own component, with its own state · the sections shared one `useState` among
  four dialogs · moving the sections whole, which would not regroup anything
- The titles are declared in `catalog.families.ts` and a spec checks them against what each family
  draws · the gallery and the search need them before the lazy module comes
- The address of an example is followed through its link in the index, once the search has left ·
  a dialog that closes gives the focus back, which undid the jump
- No redirects from the old ids (`/ui/fields`…): an unknown family shows the gallery · it is a sample
- The `CommandPalette` example gave up its shortcut · it is the one of the search of the catalog

## Verification

- Gate: lint, stylelint, tsc and `build:dev` with no errors; 284 files and 3721 tests pass, 98.5 %
  of statements
- Manual (Edge, dev server): the gallery and the eleven families at 1440, 900 and 390 px, with no
  console error and no page that scrolls sideways; the gallery in light, dark and pure black; the
  search from the gallery, to the same family, again to the same example and to one already
  loaded, each with the focus on its example and the index marking it; the index follows the scroll
- Inventory: the examples are the same as before; only «Icons (N)» changed its title

## Not included / assumptions

- The toolbar of the appearance is the one there was; no code view and no button to copy a link.
