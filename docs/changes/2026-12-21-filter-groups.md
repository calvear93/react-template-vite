---
status: done
---

# Filters in groups: FilterGroup

## Goal

The filters of a list that go together go under a small title, plain or in a box. It is optional.

## Plan

- [x] Spec first: `FilterGroup.spec.tsx`
- [x] `components/filter-group/`; `groupVariant` in `FilterBar` / `FilterPanel`; `useFilterBarColumns`
- [x] Barrel, lib README, skill row, catalog example

## Decisions

- A group without a `title` is a ghost: no line, no role, the same width as a box · loose filters line up with the
  fields of the boxes
- 1, 3 or 6 columns measured from the width of the bar · a container query needs an element around the form, which the
  bar does not have, and the bar already measures itself to fold
- The boxes have their own three columns, the plain groups a subgrid · in a subgrid the padding of the box would make
  its outer columns narrower
- A group of more than three fields takes the whole row
- The end of the bar goes over the room a last group leaves free (`data-over`), never inside a box · in a row of its own
  it left the card a line taller

## Verification

- Gate: lint, stylelint, format, tsc, `test:dev --coverage` (3758 passed) and `build:dev` OK
- Manual, Edge on `/ui/data` at 1920, 1440, 900 and 390 px: the fields of a ghost have the left
  and the width of those of the boxes; «Clear filters» is on the row of the last fields; folded, the groups go one under
  the other in the drawer

## Not included / assumptions

- Groups are for the `grid` layout. Despacho takes this on its next template upgrade.
