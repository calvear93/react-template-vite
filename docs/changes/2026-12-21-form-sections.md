---
status: done
---

# A long form in sections, with an index of what is missing

## Goal

`FormSections` and `FormSection` lay a long form out in sections, with an optional index at the left or on top that
follows the reading and may say which sections are complete or how many data they still need.

## Plan

- [x] Spec first: `FormSections.spec.tsx`, new cases in `SectionNav.spec.tsx`
- [x] `SectionNav`: states `incomplete` and `optional`, `missing`, `hints`, `summary`, `placement`
- [x] `components/form-sections/`: both components, `useSectionStatus`, the model that reads a section
- [x] Barrel, lib README, skill rows, catalog example

## Decisions

- Every part is opted in (`showNav`, `showStatus`, titles, sections) · asked for by the user
- The status is read from the `ValidityState` of the controls, never by calling `checkValidity` · it draws no error on a
  field nobody touched, and every control of the kit already reports there
- What is missing is an error only after an attempt to send · before that it is just not done yet
- A value half typed counts as missing · it is not a datum yet
- A section that asks for nothing is `optional` and out of the summary
- The boxes have no surface: the whole form, with its index, goes in one Card · asked for by the user; a box on the
  page, or beside a card of its own, reads as a badly drawn card
- With the index as a row the root is not a grid · a sticky element cannot leave its grid row

## Verification

- Gate: lint, stylelint, format, tsc, `test:dev --coverage` (3758 passed) and `build:dev` OK
- Manual, Edge on `/ui/flows`: filling «Accident» turns «2 fields missing» into «Complete» and the summary into
  «2 of 4 complete»; sending marks the rest as errors; cards and boxes, index at the side and on top, 1440 / 900 / 390 px;
  its words in English and in Spanish, by the language of the app

## Not included / assumptions

- A page that fills a field without an event and without drawing FormSections again gives the `state` itself.
