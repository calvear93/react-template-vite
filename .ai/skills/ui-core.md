# Skill: UI kit (`#libs/ui-core`)

The UI kit of the template, in React + plain CSS. **Every screen is built from it**: check the
kit before writing any element, and never redraw one it already has. API reference and tokens:
[`src/libs/ui-core/README.md`](../../src/libs/ui-core/README.md); live catalog: the `/ui` route
(`pnpm start:dev` → `http://localhost:3003/ui`).

## Pick the component

| Need                                                                            | Use                                                                                                                                                                                                 |
| ------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The frame of the app, a page, its heading                                       | `AppShell` (in `AppLayout`), `Page`, `PageHeader`                                                                                                                                                   |
| An action / a link that looks like one                                          | `Button` (`href` makes it a link); secondary ones in a `DropdownMenu`                                                                                                                               |
| The actions of a row or a toolbar, as icons                                     | `IconButton` (its text is its name and its hint); what removes → `variant='ghost-destructive'`                                                                                                      |
| The actions of a right click on a row, a tile, a node                           | `showContextMenu(event, items, { label })`, as a shortcut to what a `DropdownMenu` in sight offers too                                                                                              |
| An action that must wait before it is repeated («Resend code»)                  | `CountdownButton` (`seconds`, `labels.waiting`)                                                                                                                                                     |
| The actions at the end of a page or a form                                      | `ActionBar` (`secondary`, `status`; sticky at the bottom)                                                                                                                                           |
| A form field                                                                    | `Field` + `Input` / `Textarea` / `Select` / `Checkbox` / `RadioGroup` / `Rating` / `SegmentedControl` / `TimeGrid` / `Slider` / `Switch` (a group needs no `legend` inside a Field)                 |
| Rows of fields the person adds and removes (contacts, witnesses)                | `Repeater` (`items`, `onValueChange`, `renderItem`, `createItem`, `getKey`, `max`; `reorderable` to move them)                                                                                      |
| Shortcuts to the sections of a long form                                        | `SectionNav` (`items` with the ids, `state`, `missing`)                                                                                                                                             |
| A long form in sections, with an index and what is missing in each one          | `FormSections` (`showNav`, `showStatus`, `navPlacement`) with a `FormSection` per part, inside the `<form>`; `variant='box'` only with the whole form in one `Card`                                 |
| A phone, a date, a time                                                         | `InputPhone`, `DatePicker` (ISO `YYYY-MM-DD`), `TimePicker` (`HH:mm`; `picker`: columns, list, clock)                                                                                               |
| A period «from / to», typed or picked                                           | `DateRangePicker` (`presets={useDateRangePresets()}`); on the page → `Calendar mode='range'`                                                                                                        |
| The period of a list, among its filters                                         | `PeriodFilter` (`today` of the server, `whenEmpty` for the one it reads for none; `startName` / `endName` in a `FilterBar autoSubmit`)                                                              |
| A month or a year alone                                                         | `MonthPicker` (`YYYY-MM`), `YearPicker` (`YYYY`); on the page → `MonthCalendar`, `YearCalendar`                                                                                                     |
| When something happened or is due: a date and a time                            | `DateTimePicker` (`max={nowIsoDateTime()}` for the past)                                                                                                                                            |
| A free time of an agenda, to book one                                           | `TimeGrid` (`start`, `end`, `interval`, `unavailable`)                                                                                                                                              |
| A color, an icon the person gives to something (a unit, a category)             | `ColorPicker`, `IconPicker`; in a `Popover` when the page is short of room. The colors of the app itself: tokens                                                                                    |
| A day or a week of resources (operating rooms, boxes) and what takes them       | `ResourceSchedule` (`resources`, `blocks`, `categories`, `view`; the colours named by its `Legend`)                                                                                                 |
| An agenda of appointments, shifts and leaves, by month or by week               | `EventCalendar` (`events` with ISO `start` / `end`, `view`, `date`, `onEventOpen`, `onSlotSelect`)                                                                                                  |
| A code sent to the person; a score of stars                                     | `PinInput`; `Rating` (`readOnly` to show one)                                                                                                                                                       |
| A range of a scale (age 18–65)                                                  | `Slider range` (`startName` / `endName`, `minDistance`)                                                                                                                                             |
| A password                                                                      | `PasswordInput` (`autoComplete='new-password'` where one is chosen)                                                                                                                                 |
| A few known options, one                                                        | `Select` (native; an item with `options` is a group, a heading only; `badge` + `compact` for a narrow column)                                                                                       |
| A long known list, one, searched                                                | `SearchSelect`                                                                                                                                                                                      |
| Several options at once                                                         | `MultiSelect` (`searchable` for a long list; `badge` + `compact` for a narrow column)                                                                                                               |
| Several free texts (keywords, codes, emails)                                    | `TagsInput` (known options → `MultiSelect`)                                                                                                                                                         |
| Nested data to browse or choose from                                            | `Tree`; in a form → `TreeSelect` (`searchable`, `checkable`; `pickParents` when a parent is a value too)                                                                                            |
| Options that come from an API, searched                                         | `Combobox`; people → `PeoplePicker`                                                                                                                                                                 |
| An amount of money                                                              | `InputAmount` (value: a number, or `null`; `currency` when it is not the app's)                                                                                                                     |
| A measure, a dose, a count (decimals, a unit, limits)                           | `NumberInput`; a value on a scale → `Slider`                                                                                                                                                        |
| Two to four exclusive options, as buttons                                       | `SegmentedControl`; with descriptions → `RadioGroup`                                                                                                                                                |
| A file                                                                          | `FileUpload` (`maxSize`, `progress`); several → `FileUpload multiple` (`maxFiles`, `maxSize`, `getProgress`)                                                                                        |
| A signature (a consent, a reception)                                            | `SignaturePad` in a `Field` (`name`, `onValueChange(dataUrl)`); typed with the keyboard too                                                                                                         |
| A list from data                                                                | `DataTable` (+ `FilterPanel` above, or a `FilterBar` in its own `Card`, mounted once: a change reloads the rows only, under `LoadingOverlay`; `Pager` below: page it, do not show hundreds of rows) |
| A filter by the title of a column, as a spreadsheet                             | `filter` of a `DataTable` column (`ColumnFilter`; options `columnValues`, rows `matchesColumnFilter`)                                                                                               |
| Rows to act on several at once (approve, reject)                                | `DataTable selectable` (`selected` / `onSelectedChange`, `bulkActions`, `isRowSelectable`, `getRowLabel`)                                                                                           |
| A list that loads or fails                                                      | `DataTable status` (`loading`, `error`) + `error` + `onRetry`: no `LoadingOverlay` or `AsyncSection` around it                                                                                      |
| Columns the person hides, a tighter table                                       | `DataTable columnMenu` (`hideable: false` on a column, `storageKey` to remember)                                                                                                                    |
| The filters of a list on a phone                                                | `FilterBar activeCount`: narrow, it folds behind «Filters (n)» by itself                                                                                                                            |
| Filters that go together, under a small title                                   | `FilterGroup title` in the bar (`groupVariant='box'` for boxes); without a title, loose fields that line up                                                                                         |
| Rows to a file for a spreadsheet; a file to import, checked before              | `CsvExportButton` (`toCsv` + `downloadCsv`); `parseCsv` + `ImportPreview` (CSV only, no XLSX)                                                                                                       |
| A list and its detail side by side, the width set by the person                 | `Splitter` (`start`, `end`, `storageKey`)                                                                                                                                                           |
| Many rows to type or to paste from a spreadsheet                                | `EditableGrid` + `const grid = useEditableGrid()` (`grid.getRows()`, `setRows()`, `markErrors()`, `fill()`)                                                                                         |
| A record                                                                        | `Card` + `DataGrid`; history → `Timeline`; figures → `KpiRow`                                                                                                                                       |
| The items of a list as cards, each with what places it (a bed, a room, an hour) | `TileCardGrid` of `TileCard` (`tile`, `title`, `status`, `meta`, `detail` for what is cut, `action`; `href` makes the whole card lead); their group → `GroupHeader`, many → `Pager`                 |
| Figures by category; the parts of a whole                                       | `BarChart` (`stacked`, `orientation='horizontal'`); `DonutChart` (one share → `RingProgress`)                                                                                                       |
| A figure over time (per month, per reading); a trend inside a cell or a KPI     | `LineChart` (`reference` for a normal range, `fit` for values far from zero, `null` = no reading); `Sparkline` (`values`, `dot`, `tone`)                                                            |
| What the colours of a chart, an agenda or a map mean                            | `Legend` (`items`: `label`, `color`, `value`)                                                                                                                                                       |
| Periods of days of one subject (sick leaves, rests)                             | `PeriodTimeline` (`periods`, `label`); milestones in order → `Timeline`                                                                                                                             |
| The patient of a clinical screen, always in sight                               | `PatientBanner` (`name`, `documentNumber`, `birthDate`; `flags`: typed clinical alerts by `kind` and `severity`; `alerts`: the screen's own `Badge`s); folds to a line once stuck                   |
| Loading / empty / error                                                         | `Spinner` or `Skeleton` (a refresh over what is shown → `LoadingOverlay`) / `EmptyState` / `Alert tone='danger'` or `ErrorAlert`                                                                    |
| How a wait is drawn                                                             | `variant` of `Spinner` (`core`) or of `Loading` (`drops`): one of `SPINNER_VARIANTS`; the logo of the app → `Loading mark`; the wait of a whole page → `Loading fill`                               |
| The places of a menu told apart at a glance                                     | `tile` in the items of `AppShell`; elsewhere `IconTile` (decoration: the name goes next to it)                                                                                                      |
| An area that loads its own data: loader, error with «Retry», empty              | `AsyncSection` (`isLoading`, `error`, `isEmpty`, `onRetry`)                                                                                                                                         |
| A status                                                                        | `Badge`, `StatusDot`; a count or a dot on an icon or an avatar → `Indicator`                                                                                                                        |
| Several tags in a cell                                                          | `BadgeList` (`items`, `max`: the rest is «+N», named in its hint)                                                                                                                                   |
| A modal task / a form that saves                                                | `Dialog` / `FormDialog` (`isDirty` asks before dropping changes, `load` waits for its data); beside the page → `Drawer`                                                                             |
| Ask before leaving a form with changes                                          | a page → `useUnsavedChangesGuard(isDirty)` (`src/app/layouts/app/`); a dialog → `FormDialog isDirty`; a handler of its own → `useUnsavedChanges(isDirty).confirmLeave()`                            |
| Something only who has a permission sees                                        | `PermissionGate` (`permission`, `anyOf`, `allOf`, `fallback`) under `PermissionProvider can`; in code `usePermission()`. It hides, the API enforces                                                 |
| End a session after a time without activity, warned first                       | `IdleWarning` (`timeout`, `warnBefore`, `onTimeout`), mounted once in the layout; a warning of its own → `useIdle()`                                                                                |
| A small panel hanging from a button                                             | `Popover` (not modal); a hint on a control → `Tooltip`                                                                                                                                              |
| A preview of a person or a record named by a link                               | `HoverCard` (`content`); a hint of a few words → `Tooltip`                                                                                                                                          |
| Sections that fold                                                              | `Accordion` + `AccordionItem`; one alone → `Collapsible`                                                                                                                                            |
| «Are you sure?»                                                                 | `const confirm = useConfirm()` → `await confirm({ title, tone })`; irreversible → `requireText`                                                                                                     |
| A notice to read, a choice, a text                                              | `const { alert, choose, prompt } = useDialogs()` → `await choose({ title, options })`                                                                                                               |
| «Saved» / «could not save»                                                      | `toast(message, { tone })` — inside a dialog, show the error in it                                                                                                                                  |
| Views of one subject, steps, a trail                                            | `Tabs`, `Stepper`, `Breadcrumb`                                                                                                                                                                     |
| A process in steps with «Back» / «Next» (a request, a claim)                    | `Wizard` (`steps` with `onNext`, `onSubmit`; `allowStepJump`); the steps alone → `Stepper`                                                                                                          |
| Go to a page or run an action from the keyboard, anywhere                       | `CommandPalette` (Ctrl + K; mounted once, in the layout)                                                                                                                                            |
| A shortcut of the keyboard for a page                                           | `useHotkeys([{ keys: 'mod+k', onPress }])`                                                                                                                                                          |
| Something that must not be printed, or only printed                             | `data-print='hide'` / `data-print='only'` on any element or kit component                                                                                                                           |
| The settings of the person                                                      | `SettingsDialog` (theme, text size, language, contrast, links, motion + the app's `sections`); `useTheme()`                                                                                         |
| What the app is and its release, for support                                    | `SettingsDialog` with `about`: «About», always last (`AppLayout` gives it; its text, in `app.help.ts`)                                                                                              |
| Teaching a person to use the app, over its pages                                | `tutorials` of `app.help.ts` + `src/app/tutorials.json`, parts named with `data-tour` (kit README → Tutorials); `startTour()`                                                                       |
| The shortcuts of the app, and their list                                        | `shortcuts` of `app.help.ts`: `menu` (Alt + 1 to 9) and `items` (the app listens with `useHotkeys`)                                                                                                 |
| The mark of the app: its icon, color and area                                   | `src/app/app.identity.ts` (over the menu and in «About»)                                                                                                                                            |
| A search over the app, in the header (Ctrl + K)                                 | `search` of `app.help.ts`: `true` for the pages of the menu, or `{ actions }` to add more                                                                                                           |
| An icon                                                                         | `Icon name` (see `ICON_NAMES`)                                                                                                                                                                      |
| Copy an id or a code with one press; a shortcut written out                     | `CopyButton value`; `Kbd` (`keys={['mod', 'K']}`)                                                                                                                                                   |
| A long text that should not take the whole page                                 | `Spoiler` (`maxHeight`)                                                                                                                                                                             |
| A KPI share as a ring; a page that takes a moment to arrive                     | `RingProgress`; `NavigationProgress` (already in `AppLayout`)                                                                                                                                       |
| A Chilean RUT                                                                   | `InputRut` (kept for apps of that country)                                                                                                                                                          |

Not there? Compose it from kit components in `src/app/components/` (or the page's
`components/`). Only a piece that is generic and reusable goes into the lib — that is a change
under `src/libs/**`: non-trivial, with a change record.

## Rules

- Import from `#libs/ui-core` only (the barrel); never a deep path into the lib.
- **Style with tokens:** in a CSS Module use `var(--ui-space-*)`, `var(--ui-color-*)`,
  `var(--ui-font-size-*)`, `var(--ui-radius-*)`, `var(--ui-shadow-xs … xl)` (`side-*` for a
  surface at an edge),
  `var(--ui-duration-*)` — never a hex. A focus ring is
  `outline: var(--ui-ring-width) solid var(--ui-color-ring)`; a corner of `--ui-radius-control` or
  `-surface` also says `corner-shape: var(--ui-corner-shape)`, a circle never; a state is never told by a color
  alone.
- **The color of the app is an accent, never a surface:** a page, a card or a quiet fill is
  neutral (`--ui-color-page`, `-card`, `-muted`, `-secondary`); royal blue is for what acts, what
  is chosen, the focus and a link (`--ui-color-primary-fill`, `-control-checked`, `-ring`,
  `-link`). Never a fixed blue: the person may have chosen another accent, and the tokens follow
  it. Glass (`--ui-material-*`) is for what floats over the page, not for content.
- **Density:** the compact density (`data-density='compact'`) makes the space tokens, the control
  heights, `--ui-size-row` and `--ui-size-touch-min` smaller, and a component follows with no rule
  of its own: every padding, margin and gap is a `--ui-space-*` token (never a literal), and what
  is a size (a box, a dot, an icon) is a `--ui-size-icon-*` token or a length of its own, never a
  space token. Check a new component at `/ui` with the compact density too.
- **Motion:** animate with `var(--ui-duration-*)` and nothing else is needed for reduced motion
  (the tokens become `0s`). Keyframes move only `opacity` and transforms (`styles/motion.spec.ts`).
  What slides or comes in takes `--ui-easing-spring` with
  `--ui-duration-spring`; a color never does. Never `@media (prefers-reduced-motion)`: what needs its own rule uses
  `:root[data-motion='reduce'] &`. The kit's CSS lives in cascade layers, so a class passed
  through `className` always wins: no `!important`, no deeper selectors.
- **Links:** give `href` to the kit's components; they render through `RouterLink` (set once in
  `App.tsx`). Do not wrap a kit `Button` in a router `Link`.
- **Language:** the kit writes in the locale of the app (`APP_LOCALE`, given to `UiProvider`;
  English without one) or the one its user chose. Nothing a language decides is written by hand
  — no array of months, no `count === 1 ? … : …`, no separator, no «5 min ago», no date pattern.
  Use the functions of the kit (`formatDate`, `formatRelative`, `formatNumber`, `formatAmount`,
  `monthNames`, …) and, in a component, give them the `locale` of `useLocale()`:
  `formatDate(order.date, locale)`.
- **Texts:** the kit's own are those of the language and are overridable (`labels`, `messages`,
  `UiProvider texts`). The app's copy is the app's: the kit translates only itself.
- **Accessible by construction:** keep the names the components ask for (`label`, `legend`,
  `caption`, `aria-label` on an icon-only control). A field's error goes in `Field error`, not in
  a toast.
- **Dates** travel as ISO texts (`YYYY-MM-DD`) and are shown with `format*`; an amount travels as
  a number.

## Tests

- Wrap in `<UiProvider>` whatever uses `useConfirm()` or `useDialogs()`, raises toasts or needs
  router links (`link={RouterLink}` + a router). Call `dismissToast()` in `afterEach` when a test
  raises one.
- A test sees the kit as it is by itself: English, `en` formats, US dollars. Query by role and
  name (`getByRole('button', { name: 'Save' })`); a `Combobox` list is a `listbox` of `option`s,
  a `DatePicker` and a `TimePicker` open a `dialog`, `AlertDialog` is an `alertdialog`; a
  `SearchSelect` / `MultiSelect` is a `combobox` named by its label whose text is its value, and
  a `SegmentedControl` a `radiogroup` of `radio`s. The dialogs of `useDialogs()` are an `alertdialog`
  (notice, confirmation, choice) or a `dialog` with one `textbox` (prompt); `SettingsDialog` is a
  `dialog` whose categories are `tab`s.
- An `EditableGrid` is a `grid` named by its `label`; a cell is a `textbox` (a `combobox` in a
  column that suggests or has options) named “<title>, row <n>”. Type with `fireEvent.input` and
  confirm with `fireEvent.blur` (or Enter); read its rows through the controller of
  `useEditableGrid()`. Over 100 rows only its first ones are in a spec.
- Those dialogs and that window are loaded on demand in a browser. A spec finds them at once
  (`getByRole`): the setup file `__mocks__/preload.setup.ts` loads them before each spec file.
  The path where they are not there yet is tested with fresh modules (`vi.resetModules()` and a
  `vi.doMock` of the part): see `Dialogs.loading.spec.tsx`.
- A spec of what is drawn again counts something each row reads when it is drawn (a getter on
  its data), never the calls to a function the React Compiler may keep: see
  `internal/listbox/Listbox.spec.tsx`.
- A test that changes the language (`setLocale`, `configureLocale`) undoes it in its cleanup
  (`setLocale(null)`, `configureLocale({})`).
- A `ColumnFilter` is a button “Filter <column>” that opens a `dialog` of the same name: a
  `searchbox`, the `checkbox` “Select all” and one per value, “Clear” and “Apply”. A
  `BarChart` / `DonutChart` is an `img` named by its `label`, its data a `table` of that name; each
  mark carries its tooltip text as its label (`getByLabelText`); a `LineChart` is the same, and
  names its series and references in a `list` “Legend”; a `Sparkline` is an `img` named “<label>:
  from A to B; lowest X, highest Y”.
- The hint of a select or a picker (compact, or cut) is a `Tooltip`, not a `title`: a spec reads
  it with `hintOf(control)` (`__mocks__/hint.mock.ts`).
- `RadioGroup`, `SegmentedControl`, `Rating` and `TimeGrid` are a `radiogroup` of `radio`s named by
  their `legend` or the label of their Field; an invalid one has `aria-invalid='true'`. A
  `Slider range` is a `group` with two `slider`s “From” and “To”.
- A `clearable` `Input` / `Combobox` has a button “Clear” only while it has text. The bar of an
  upload is a `progressbar` named “Uploading file” / “Uploading <name>”: `toHaveValue(40)`.
- The `flags` of a `PatientBanner` are a `list` “Clinical alerts”; one with a detail is a `button`
  “<label> (High severity)”. A dialog without a tone is `tone='neutral'`. Chrome texts go through
  `labels` (`confirm({ labels: { cancel } })`); `confirmLabel` and `submitLabel` stay props.
- A `DataTable` with `status` or `selectable` says its state in a `status` (“Loading”, “3
  selected”) and in `data-status` / `aria-busy`. Selection: the `checkbox` “Select <first cell
  or getRowLabel>”, “Select all” (`toBePartiallyChecked()`), then the buttons of `bulkActions`.
  Its column menu is the button “Columns” → a `dialog` “Columns”. A `FilterBar` never folds in a
  spec (no layout).
- A `PasswordInput` is found by its label (`getByLabelText`: it has no role while hidden), its
  toggle a `button` “Show password” with `aria-pressed`. An `EventCalendar` is a `grid` named by
  its period (“December 2026”), an event a button “<title>, <day>, 09:30 – 10:00”; both layouts
  of its month are in the page, so scope a query to the grid.
- Vitest does not apply CSS: assert roles, names, ARIA and `data-*`, never a class or a color.

## Adding to the kit

1. Scaffold `react-ui-component` → `src/libs/ui-core/components/<kebab>/` (component, CSS Module
   inside `@layer ui.components`, spec); export it from `index.ts`.
2. Follow the lib README → _Conventions for components_ (native first, zero dependencies, no
   text outside `i18n/en.ts` and `i18n/es.ts`, `className` / `ref` passthrough, behaviour in a
   hook).
3. Add its example to a family of the catalog (`src/app/pages/ui-catalog/families/<family>/`), its
   title to that family in `catalog.families.ts` (the index and the search read it there) and its
   row to the README table.
4. Check it in the browser in light, dark and high contrast, in both languages, at 1280 and
   390 px, and with the keyboard only.

A new icon: copy its shapes from lucide into `icon/icon.registry.ts`.
