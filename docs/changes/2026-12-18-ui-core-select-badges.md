---
status: done # planned | in-progress | done | dropped
---

# Badges in Select and MultiSelect, and a compact field that shows only them

## Goal

A narrow table column with a Select (a role per user) or a MultiSelect (the sites of each user)
spent its width on long labels. An option (and the placeholder) of `Select` and `MultiSelect` now
takes a `badge` (a short code in a Badge ahead of its label), and `compact` shows closed only the
badges, the labels as tooltip and for screen readers. Without badges nothing changes.

## Plan

- [x] Specs first: `Select.spec.tsx` and `MultiSelect.spec.tsx` (badge in the list, hidden from
      readers; placeholder with a badge; compact closed; nothing changes without badges)
- [x] `OptionBadge` (`{ text, tone? }`, the tones of Badge) on `SelectOption`, `ListOption` and the
      placeholders; `Select` `compact` (implies `truncate`), the label as its tooltip
- [x] `ListPicker` `compact`: the badges of what is picked (at most three and a «+N») or the
      placeholder's, no count, the labels in the tooltip and a visually hidden text; its list
      as wide as its labels (`matchWidth` off, at most 28rem); `MultiSelect` passes it
- [x] Catalog example (`/ui` → Pickers: «Select and MultiSelect: badges and compact»), README
      rows, ui-core skill rows

## Decisions

- `tone` (Badge's prop), not `kind` · one vocabulary with the Badge it draws · a second name for
  the same thing
- The badge and the « · » separator are `aria-hidden`; the option keeps its label in `data-label`
  for the tooltip · readers hear the label; a native-drawn select still reads «ADM · Admin» · the
  `label` attribute would replace the badge in the customizable select
- Compact drops the count beside the field · the badges and the «+N» already say how many
- A compact list is as wide as its labels (`matchWidth` off, at most 28rem) · at the width of a
  field of badges each label would wrap
- `compact` is exposed on `MultiSelect` only; `SearchSelect` options take a `badge` in the list
  (shared `ListOption`) · no use case for a compact single picker yet

## Verification

- Gate: `pnpm lint` → 0 problems; `pnpm stylelint` → clean; `tsc --noEmit` → 0 errors;
  `pnpm build:dev` → built; `pnpm test:dev --coverage --run` → 255 files, 3720 tests passed,
  coverage 98.49 % statements / 95.65 % branches
- Manual (Edge via playwright-core, `/ui` → Pickers, 1280×900): compact Role 106 px wide showing
  only «ADM» (label `display: none`), tooltip «Administrator (every module)»; Offices shows
  «NYC», «LON», tooltip with both labels; Offices (many) «NYC SFO SAN +2», 42 px high (one line);
  open compact list 259 px with one line per option (36 px); no console errors

## Not included / assumptions

- A Select without `truncate`/`compact` shows closed the browser's text of the option,
  «ED · Editor…» (badge as text), as in a native-drawn select
