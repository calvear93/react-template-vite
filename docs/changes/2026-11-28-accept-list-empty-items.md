---
status: done # planned | in-progress | done | dropped
---

# The empty items of an `accept` list name no file

## Goal

A defect of ui-core found by a review of a project that uses these components. `isAccepted` kept
the empty items of an `accept` list: with `.pdf,` (a comma at the end, or two in a row) the item
`''` was compared with the type of the file, and a file whose type the browser does not know says
`''` too. So a `setup.exe` dropped on a `FileUpload` that asks for `.pdf,` was taken. The picker of
the browser filters by `accept`; a dropped file is checked only here.

## Plan

- [x] Spec first, failing: a file of no type with `.pdf,`, `.pdf,,image/*` and ` , .pdf` is
      refused; a list that names nothing (`,`, a space) takes every file
- [x] `components/file-upload/file-upload.model.ts`: `isAccepted` drops the empty items; with none
      left it takes every file

## Decisions

- A list that names nothing takes every file · it is what an empty `accept` does here and what the
  picker of a browser does with one · refusing every file, which would leave a field nobody can
  fill because of a comma
- `accept` gets `''` as its default instead of `string | undefined` · the same callers, one branch
  less
- The other lists these components read were checked and none keeps an empty item (`splitTags`,
  the words of a search, the tokens of `aria-describedby`); the rest cut a value of a fixed shape

## Verification

- Before the fix four of the six new cases failed (the three refusals, and a space as `accept`,
  which refused a PDF); they pass after it, and the eight cases there were pass untouched.
- Gate: `pnpm lint` 0 errors (3 warnings, none in these files), `pnpm stylelint` clean,
  `tsc --noEmit` clean, `pnpm build:dev` built, `pnpm test:dev --coverage --run` → 197 files, 2,813
  tests passed (2,807 before).
- Edge on the catalog (`vite` dev server, the page of pickers), its four file uploads given a PDF
  and a `setup.exe` of no type: the one that asks for `.pdf,image/*` takes the PDF and refuses the
  other with its message; the one that asks for `.csv` refuses both; the one of several files lists
  the PDF and says why the other is not taken; no console errors. The module the page loads answers
  `false` for the untyped file with `.pdf,` and `.pdf,,image/*`, `true` for a PDF with `.pdf,`.

## Not included / assumptions

- The message of a refused file still writes `accept` as the caller wrote it, its commas included.
