---
status: done # planned | in-progress | done | dropped
---

# Number, slider, tags, PIN and rating fields

## Goal

The kit gains the fields its sibling kit got: NumberInput (a measure with decimals, a unit and
limits), Slider (a value on a scale), TagsInput (free texts as tags), PinInput (a short code, a box
per character) and Rating (stars), in the language and the number format of the app. The label of
a `Field` gets an id its context carries, which names a group of controls such as a PIN's boxes.

## Plan

- [x] The five components, with their models and hooks, and their texts in `i18n/en.ts` +
      `i18n/es.ts` (`numberInput`, `numberMessages`, `pinInput`, `pinMessages`, `rating`,
      `tagsInput`, `tagsMessages`)
- [x] Everything a language decides follows the locale: NumberInput's decimal separator
      (`decimalSeparator(locale)`, a comma or a dot typed taken as it), the default text of a
      Slider's value, the list and the counts TagsInput says, the figure of a Rating
- [x] `FieldContext.labelId`: `Field` and `SettingsRow` give their label the id
      `<control id>-label`; PinInput's group is named by it
- [x] Specs: those of the sibling kit run in Chile (`inChile()`), and one `*.english.spec.tsx` per
      component in the kit's own English
- [x] Catalog: the five examples in `fields`, in English
- [x] Barrel, README rows, `ui-core` skill row; gate; browser check

## Decisions

- Texts as `UiTexts` entries, counted ones as a `CountedText` (`['Added: {list}', …]`) filled with
  the locale's plural, list and number · the kit's way of saying a count in any language · a
  function of a count per language
- The decimal separator is the locale's, a keyboard's comma or dot both taken as it · a measure is
  typed with whatever key is at hand · the separator of one country fixed
- `labelId` in the context of a Field · a group of boxes has no element a `for` can point to ·
  looking the label up in the document from an effect

## Verification

- `vitest run` of the five folders, field and settings-dialog: 164 passed; coverage of the five
  folders 98.96 % statements, 94.17 % branches.
- `eslint --fix`, `stylelint --fix` and Prettier clean on these files; `tsc --noEmit` clean but for
  the catalog's imports, which wait for the barrel.
- Gate (every part integrated): `pnpm lint` 0 errors (3 warnings, all older: `Dialog.spec.tsx`
  543/552 and `Tabs.tsx` 153), `pnpm stylelint` clean, `tsc --noEmit` clean, `pnpm build:dev` built,
  `pnpm test:dev --coverage --run` → 196 files, 2,757 tests passed (99.17 % statements).
- Browser: Edge on the catalog (`/ui/<section>`, port 3008), light and dark, 1280 and 390 px: the
  27 new examples render with no console error; the round steps of the calendars and the
  paginations measure 36 × 36.

## Not included / assumptions

- The barrel, the README and the skill are integrated by whoever owns them.
