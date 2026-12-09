---
status: done # planned | in-progress | done | dropped
---

# One rule for texts, tones, values and groups of choices

## Goal

The work template's kit brought its API in line on 8 December, breaking and with no aliases: a
text of the kit's chrome is overridden one way, a `tone` means the same everywhere, every control
names its value and its open state the same, and a group of choices follows its `Field`. Ported by
hand into this bilingual kit, where the texts live in `i18n/en.ts` and `i18n/es.ts`.

## Plan

- [x] Texts: the loose `*Label` props of chrome become `labels?: Partial<UiTexts['<component>']>`

    | Component                                     | Old                                    | New                                          |
    | --------------------------------------------- | -------------------------------------- | -------------------------------------------- |
    | `Alert`, `ErrorAlert`, `Dialog`, `Drawer`     | `closeLabel`, `supportLabel`           | `labels.close`, `labels.support`             |
    | `Toaster`                                     | `closeLabel`, `label`                  | `labels.close`, `labels.region`              |
    | `Chip`, `FilterChips`, `Label`, `Tab`         | `removeLabel`, `allLabel`, …           | `labels`                                     |
    | `DataGrid`                                    | `emptyLabel`, `booleanLabels`          | `labels.empty`, `labels.yes`, `labels.no`    |
    | `KpiRow`, `UserMenu`                          | `linkLabel` of the row, the fixed name | `labels`                                     |
    | `AlertDialog`, `PromptDialog`, `ChoiceDialog` | `cancelLabel`                          | `labels.cancel`; `confirmLabel` stays a prop |
    | `FormDialog`                                  | `cancelLabel`, `closeLabel`            | `labels.cancel`, `labels.close`              |
    | `confirm()`, `choose()`, `prompt()`           | `cancelLabel`                          | `labels.cancel`                              |
    | `alert()`                                     | `closeLabel`                           | `confirmLabel`                               |
    | `SearchSelect`, `MultiSelect`                 | `labels.placeholder`                   | `placeholder`                                |

- [x] Tones: every `tone` derives from `Tone` (`internal/tone.ts`, exported); a dialog's
      `'default'` is `'neutral'`; `StatusDot` defaults to `neutral`
- [x] Values: `onValueChange` in `ColumnFilter`, `Repeater`, `SignaturePad`, `FileUpload` (one and
      several); `EditableGrid` `onRowsChange(count)`; `Spoiler` `open` / `defaultOpen` /
      `onOpenChange` (`data-open`)
- [x] Groups: `RadioGroup`, `Rating`, `SegmentedControl` and `TimeGrid` are a
      `fieldset role='radiogroup'` with `legend` optional, `hint`, `error`, `required`, completed
      by their Field (`internal/field/use-field-group.hook.ts`); `Checkbox` takes its Field; sizes
      `sm` / `md` / `lg` in `Checkbox`, `RadioGroup`, `Rating`, `SegmentedControl`, `PinInput`,
      `Slider`; `Rating` tells `null` when emptied
- [x] New in the same pass: `Slider range` (two thumbs, `startName` / `endName`, `minDistance`),
      `clearable` in `Input`, `Combobox` and `MultiSelect`, `FileUpload` `maxSize` and `progress` /
      `getProgress`, `useHotkeys` exported
- [x] Texts added in both languages; catalog, lib README, `ui-core` skill; gate; browser

## Decisions

- No `X_LABELS` constants here · the texts of this kit are those of the language (`useTexts()`),
  so a component types its `labels` from `UiTexts` and a spec reads `UI_TEXTS_ES` · exporting a
  constant per component, in one language
- `FormDialog` keeps taking «Cancel» / «Close» from the texts of `Dialog`; its `labels` are those
  two and the question before dropping changes (`FormDialogTexts`)
- `DataTable` `labels.sort` is only an override: the tooltip of a sortable header is composed
  from `sortBy` and the title · every text of a language that is a function takes a count and
  texts (`i18n/texts.spec.tsx`), and this one lowered its argument
- A chrome text that counts is a `CountedText` (`filterBar.active`, `patientBanner.moreFlags`),
  written with `counted()` / `plural()` in the locale of the page

## Verification

- Gate: `pnpm lint` 0 errors, 0 warnings; `pnpm stylelint` clean; `pnpm format`; `tsc --noEmit`
  clean; `pnpm test:dev --coverage --run` → 251 files, 3,684 tests passed (98.5 % statements,
  95.7 % branches); `pnpm build:dev` built.
- Manual: Edge (playwright-core) on the 13 sections of `/ui`, 1366 px light and 390 px dark, in
  English and in Spanish: no console error, no horizontal overflow, no Spanish text in the
  English chrome; `/ui/fields` shows «Show password», «From» / «To» (es: «Mostrar contraseña»,
  «Desde» / «Hasta»).

## Not included / assumptions

- The selector of region and comuna of Chile of the work kit, and its data, are not ported.
- `TreeSelect` still takes both `placeholder` and `labels.placeholder`, as in the work kit.
- Not checked with a screen reader, nor in Safari or Firefox.
