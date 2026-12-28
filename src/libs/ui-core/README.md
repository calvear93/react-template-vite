# 🎨 #libs/ui-core — UI kit

A UI kit in React 19 and plain CSS: design tokens on a royal blue, light / dark / high-contrast
themes, icons and some eighty components that write in the language of their user. No Tailwind,
no utility framework and no runtime dependency besides React. The live catalog is the `/ui` route of the
app (`src/app/pages/ui-catalog/`): open it before building a screen.

## Setup

```tsx
// src/app/App.tsx
import { UiProvider } from '#libs/ui-core';

<UiProvider link={RouterLink} locale={import.meta.env.APP_LOCALE}>
	<AppRouter />
</UiProvider>;
```

- Importing `#libs/ui-core` loads the kit's global CSS (tokens, themes, page base) once.
- `UiProvider` keeps the theme and contrast in step with the person's choice and the system, says
  the language and the place the kit writes in (see [Language](#language)), and receives the
  app's router link (see [Links](#links)).
- `index.html` loads `/ui-theme-init.js` in its `<head>`, so a dark page never flashes white. It
  is a file (not inline) because the app's CSP is `script-src 'self'`.
- The kit names its font in `--ui-font-body`: the font of the system where it is Apple's (San
  Francisco), and **Inter** everywhere else, which the app loads (`FONT_FAMILY` in
  `env/appsettings.json`, downloaded by `vite-plugin-webfont-dl`). An app with another font sets
  that token.

## Layers

```css
@layer reset, ui.tokens, ui.base, ui.components, ui.print;
```

Every rule of the kit lives in a cascade layer; the app's reset is in `reset`, below them. So
**any unlayered rule wins over the kit** — an app CSS Module passed through `className`
overrides a component without a specificity fight. A project that adds a utility framework
which writes to cascade layers puts those layers after `ui.components` in `styles/index.css`.

## Tokens

All custom properties are `--ui-<category>-<role>[-<variant>]`. Use them in the app's CSS Modules
(`var(--ui-color-primary-fill)`). **Never a hex, a raw size or a z-index in a component.**

| Category                | Tokens                                                                                                                                                                                                                                          |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--ui-font-*`           | `body`, `heading` (the same family: headings are told by weight and size), `size-11 … size-55` (rem)                                                                                                                                            |
| `--ui-heading-*`        | `display`, `1 … 6`, `module` × `size`, `weight` (smaller below 1024 px)                                                                                                                                                                         |
| `--ui-space-*`          | `2, 4, 6, 8, 10, 12, 14, 16, 20, 24, 28, 32, 40, 48, 56, 64, 80` (px; smaller with the compact density)                                                                                                                                         |
| `--ui-size-*`           | `control-xs/sm/md/lg` (26/30/36/42; 32/36/42/48 under a finger), `row` (2.5rem, a row of a grid), `icon-xs/sm/md/lg` (12/16/20/24), `touch-min` (44), `container-max`                                                                           |
| `--ui-radius-*`         | `base` (8), `control` (10), `surface` (16), `full`; 13 and 24 where `--ui-corner-shape` is `squircle`                                                                                                                                           |
| `--ui-shadow-*`         | one scale: `xs` (a knob, the chosen tab), `sm` (a card at rest), `md` (hover on what navigates), `lg` (popups, toasts), `xl` (dialogs); `side-start` / `side-end` (a panel at an edge), `side-bottom` (a bar stuck at the bottom, cast upwards) |
| `--ui-z-*`              | `base, raised, sticky, header, overlay, panel, dialog, toast`                                                                                                                                                                                   |
| `--ui-duration-*`       | `fast` (.12s, states), `normal` (.2s, what appears), `slow` (.28s, what crosses the screen); `--ui-easing-default`, `--ui-easing-exit`; `--ui-easing-spring` with `--ui-duration-spring` (.4s, what slides or comes in)                         |
| `--ui-ring-width`       | the width of the focus ring (2px; 3px with high contrast): `outline: var(--ui-ring-width) solid var(--ui-color-ring)`; a field has a line and a halo instead (`--ui-focus-line`, `--ui-focus-halo`)                                             |
| `--ui-opacity-disabled` | the one opacity of what is disabled                                                                                                                                                                                                             |
| `--ui-color-*` app      | `primary`, `primary-fill` (AA with white: use it for fills), `primary-foreground`, `secondary`, `secondary-foreground`, `accent` (+ `-foreground`), `ring`                                                                                      |
| `--ui-color-*` surfaces | `page`, `background`, `card`, `popover`, `surface-2`, `table-head` (transparent: a color here gives tables a band), `thumb`, `muted`, `line`, `line-soft`, `border`, `input` (+ `-hover`, `-subtle`), `overlay`, `hover`                        |
| `--ui-color-*` inks     | `foreground`, `foreground-soft`, `foreground-faint`, `heading`, `link`, `muted-foreground`, `placeholder`                                                                                                                                       |
| `--ui-color-*` status   | `info`, `success`, `warning`, `danger` × `strong`, `base`, `subtle`, `text`; `danger-line`; `destructive`, `destructive-fill`                                                                                                                   |
| `--ui-color-*` controls | `control-checked` (+ `-foreground`): what is on or chosen, and the color of the app as a graphic (a progress bar, a spinner, the line of a tab)                                                                                                 |
| `--ui-color-neutral-*`  | `50, 100, 200, 300, 400, 500, 900`                                                                                                                                                                                                              |
| `--ui-chart-*`          | `1 … 6`: the categorical palette of charts and legends, per theme                                                                                                                                                                               |

**The palette.** Surfaces are neutral: a page of light gray, white cards and near-black text in
light; near-black grays in dark. The color of the app, royal blue (`#4169e1`: white text on it is
4.85:1, so it is its own fill), is **an accent and never a surface**: it paints what acts (a
solid button), what is on or chosen (a checked box, the current tab, the current page of the
menu), the focus ring and a link. `secondary` is the quiet gray fill of a second action. The
information color is a teal, so it is never taken for the color of the app; `accent` is
the **signature**: the violet of the logo, worn with the royal blue in what makes the kit itself (a
loader), sparingly. With the purple accent it is the blue (`--ui-accent-signature`). The chart palette, `--ui-chart-1 … -6`, is
categorical and owes nothing to the color of the app (a series keeps its color whatever accent
the person chose): blue, orange, teal, magenta, purple and green, each 3.9:1 or more on the card
and the page in light, and light tints of them at 6.7:1 or more in dark.

**Shape and motion.** A corner is continuous (`corner-shape: squircle`) where the browser draws it
and round elsewhere: a rule with `--ui-radius-control` or `--ui-radius-surface` also says
`corner-shape: var(--ui-corner-shape)`; a circle or a pill (`--ui-radius-full`) never does. What
slides or comes in (a thumb, a knob, a popup, a dialog) takes the spring; a color, a drawer flush
with its edge and what leaves do not. A `Tooltip` springs from the tip of its arrow, and glides
to the next one, without the spring, when the pointer moves along a row of them.

Keyframes move `opacity`, `transform`, `translate`, `scale` or `rotate` and nothing else
(`styles/motion.spec.ts` checks it; the edge of the side bar is the one exception): the browser draws those without the page, so a loader goes on
while the page is busy. A light along a line is a gradient that turns under a still mask, and a
bar that fills is moved, not widened. Glass only sees what is behind the nearest ancestor that
blurs, fades or masks: a surface of glass never goes inside one.

**Glass.** What floats over the page lets a little of it through, blurred: the bar of
`AppShell` (the page scrolls under it) and its side bar, a panel afloat over the page; menus and
every other popup; toasts; the panel of a dialog and of a drawer, and the page
behind them (out of focus, hardly). It is one material in the tokens (`--ui-material-bar`,
`--ui-material-popup`, `--ui-material-panel`: how much of its own color a surface keeps;
`--ui-material-filter`, `--ui-material-veil`, `--ui-material-edge`), mixed by each of those
components with its own surface. Cards, fields, tables and tooltips are never glass. Behind it
all the shell breathes a little of the color of the app into the page (`--ui-material-glow`): what the
glass has to show. Glass and glow turn themselves off — the tokens become opaque, no component
has a rule for it — with more contrast (`data-contrast='more'`), when the system asks for less
transparency or the person does (`data-material='reduced'`), with forced colors and in a browser without `backdrop-filter`; a pure black page
has no glow.

**Accents.** A person may choose the accent of the app among six, as on a Mac: the color of the
app (royal blue here), purple, pink, orange, green and graphite — no red, which is the color of
what went wrong. Each is a color white text reads on; the link, the ring, what is chosen and the
dark theme's lighter one are worked out from it. `styles/tokens/accent.css` holds them
(`--ui-accent-purple` …), `ACCENTS` lists them, and `data-accent` on `<html>` says which.

**Another color.** An app with its own sets `--ui-accent-default` on `:root`, after the kit's
sheet (and `--ui-color-primary-fill`, when white on it is under 4.5:1): the link, the ring and
what is chosen follow it, in every theme. It is the first of the accents a person can choose;
name it for them with `labels={{ accentDefault: '…' }}` on `SettingsDialog`.

**Contrast.** Text reaches 4.5:1; the borders of controls, the graphics that say a state and the
focus ring, 3:1 — in light, dark and both with high contrast. Two colors are **not** for text
or for the only sign of a state: `--ui-color-destructive` (an accent: the fill for white text is
`--ui-color-destructive-fill`) and `--ui-color-warning-strong` (text is
`--ui-color-warning-text`). In the dark theme shadows alone do not separate surfaces, so each
level also carries a light top edge and the surfaces step up (page → card → popover).

## Themes and the preferences of the person

| Attribute on `<html>` | Values                                     | Written by       |
| --------------------- | ------------------------------------------ | ---------------- |
| `data-theme`          | `light`, `dark` (always the resolved one)  | the theme store  |
| `data-dark`           | `black` on a dark page (absent otherwise)  | the theme store  |
| `data-accent`         | `purple`, `pink`, … (absent: the app's)    | the theme store  |
| `data-contrast`       | `more` (absent otherwise)                  | the theme store  |
| `data-motion`         | `reduce`, `full` (always the resolved one) | the theme store  |
| `data-text`           | `large` (absent otherwise)                 | the theme store  |
| `data-links`          | `underline` (absent otherwise)             | the theme store  |
| `data-density`        | `compact` (absent otherwise)               | the theme store  |
| `data-material`       | `reduced` (absent otherwise)               | the theme store  |
| `lang`                | the locale (`en`, `es-CL`)                 | the locale store |

```tsx
const { theme, resolvedTheme, highContrast, reducedMotion, system } =
	useTheme();
const { setTheme, setContrast, setMotion, setTextSize, setUnderlineLinks } =
	useTheme();
const { accent, pureBlack, setAccent, setPureBlack } = useTheme();

setTheme('auto'); // 'auto' follows the system · 'light' · 'dark'
setContrast('more'); // 'more' · 'normal' · null follows the system (prefers-contrast)
setMotion('reduce'); // 'reduce' · 'full' · null follows the system (prefers-reduced-motion)
setTextSize('large'); // 'large' · 'normal'
setUnderlineLinks(true);
useTheme().setDensity('compact'); // 'compact' · 'normal'
useTheme().setReducedTransparency(true); // no glass: surfaces are opaque, nothing is blurred
setPureBlack(true); // the dark theme on a black page (OLED screens); `pureBlack` says it
setAccent('purple'); // one of `ACCENTS`; null is the color of the app again; `accent` says it
```

`SettingsDialog` is where a person chooses all of it, and their language; `system` says what the
system asks for (`contrast`, `reducedMotion`), whatever was chosen.

**Motion.** With reduced motion (`data-motion='reduce'`: the person's choice, or the system's
while there is none) the duration tokens are `0s`: every transition and every way in or out that
takes its time from `--ui-duration-*` happens at once, with no rule of its own. So **always
animate with the tokens**. What must keep moving (a spinner) or moves without a duration (a lift
on hover) says so itself:

```css
.spinner {
	animation: spin 0.8s linear infinite;

	:root[data-motion='reduce'] & {
		animation-duration: 2.4s;
	}
}
```

**Density.** With the compact density (`data-density='compact'`, the person's choice in
Accessibility) the space tokens, the heights of controls (`28/30/36/40`), `--ui-size-row` (2rem)
and `--ui-size-touch-min` (32) are smaller, so more fits on the screen; the text, the icons and the
radii stay. It applies with a fine pointer only (`@media (pointer: fine)`): under a finger every
target keeps its size. A component follows it with no rule of its own, as long as:

- every padding, margin and gap is a `--ui-space-*` token, and every height of a control a
  `--ui-size-control-*` one — never a literal;
- what is a **size** (a box, a dot, an icon, an avatar) is a `--ui-size-icon-*` token or a length
  of its own, never a space token (it would shrink);
- an adornment inside a control is placed from the same tokens as the control's padding.

Do not write `@media (prefers-reduced-motion)` in a component: the attribute already follows the
system, and the person can choose either way. `public/ui-theme-init.js` writes these attributes
before the first paint (a dark page never flashes white, nothing animates for who asked it not
to); until it has run, the tokens ask the system directly.

- The preferences are remembered per browser (`localStorage`: `ui.theme`, `ui.contrast`,
  `ui.motion`, `ui.text`, `ui.links`, `ui.density`, `ui.material`, `ui.black`, `ui.accent`, `ui.locale`). A blocked storage keeps the choice for the
  page.
- **Pure black** is a choice for the dark theme, not a theme: with it a dark page (chosen, or
  the system's at night) is black, each surface over it a step of near black told by its line. A
  light page never wears it; the settings dialog has its switch.
- The dark theme lives in `styles/themes/dark.css` and redefines tokens only. The browser's high
  contrast (`forced-colors`) is respected by each component.
- A new component is checked in the modes (light, dark, pure black, and each with high contrast) and in
  both languages: the catalog's toolbar switches them.

## Language

One setting, the **locale**, decides how the kit writes: every `Intl` format and every text of
its components. An app says its own with `UiProvider` (`locale`, and with it `timeZone` and
`currency`); without one the kit is in English, in the time zone of the browser and in US dollars.

```tsx
<UiProvider locale='es-CL' currency='CLP' timeZone='America/Santiago'>
	…
</UiProvider>;

const { locale, currency, timeZone, setLocale } = useLocale();

setLocale('es-CL'); // the choice of this person: remembered, and it wins over the app's
setLocale(null); // back to the language of the app
```

**What follows the locale**

| What                            | How                                                                                                                                               |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| A date in figures               | The order of its parts and what goes between them: `11/05/2026` (`en-US`), `05/11/2026` (`en-GB`), `05-11-2026` (`es-CL`), `05.11.2026` (`de-DE`) |
| What `DatePicker` takes         | The same shape: its mask, its placeholder, a date pasted whole and what it says is wrong. Its value is always ISO                                 |
| Months, weekdays, a spoken date | `Intl.DateTimeFormat`; a week starts on the day the place starts it (`Calendar`: Sunday in the United States, Monday in Chile)                    |
| Numbers, percentages, plurals   | `Intl.NumberFormat`, `Intl.PluralRules`                                                                                                           |
| An amount of money              | The separators of the locale and the decimals of the **currency** (two for US dollars, none for Chilean pesos)                                    |
| How long ago                    | `Intl.RelativeTimeFormat`                                                                                                                         |
| A short name                    | The first word and the last; in Spanish, the first of the two surnames a name ends with                                                           |
| The texts of the components     | Those of the language of the locale (`es-CL` reads the Spanish ones); English for a language the kit does not speak                               |

**Formats.** Each helper takes the locale last and, without one, the current one:
`formatDate(value, locale)`. A component gives it the one of `useLocale()`, so it is drawn again
when the language changes; never call a format without it inside a component (the React Compiler
would keep the old text).

```tsx
const { locale } = useLocale();

<td>{formatDate(order.date, locale)}</td>;
```

A formatter of your own is made once per locale with `byLocale` (`format/locale.ts`), as the
kit's are. Never write a month, a plural or a separator by hand.

**Texts.** They live in `i18n/en.ts` (the shape: `UiTexts`) and `i18n/es.ts`, by component. A
component reads them with `useTexts()` and puts over them the ones it is given:

```tsx
<Dialog labels={{ close: 'Dismiss' }} … />                  {/* one text of one component */}
<DatePicker labels={{ open: 'Pick a day' }} … />             {/* some of its texts */}
<UiProvider texts={{ dialog: { submit: 'Apply' } }}>…</UiProvider> {/* for the whole app */}
```

A text with a blank is a function of what fills it (`pager.pageOf(page, pages)`) or a template
with its name in braces (`dateMessages.max`: `{date}`). A text that changes with a count is a
pair (`CountedText`): the one for one and the one for every other number, `{count}` where the
component writes it (`editableGrid.add`: `['Add {count} row', 'Add {count} rows']`). To add a
language, write its `UiTexts` next to the others and register it in `i18n/texts.ts`; an app can
also give a whole one in `texts`. `SettingsDialog` offers English and Spanish (`languages`
changes the list).

**What does not follow it**

- A time is typed and shown in 24 hours (`hh:mm`) everywhere.
- A RUT (`InputRut`, `format/rut.ts`) is a Chilean identifier: its mask is its own.
- The search that ignores accents (`fold`) and the line that says what a `MultiSelect` holds
  (names joined with commas: the value of a field, not a sentence).

## Links

Components that navigate take an `href` and render it through the link given to `UiProvider`
(default: a plain `<a>`). The lib never imports the router; the app adapts it once:

```tsx
// src/app/components/atoms/router-link/RouterLink.tsx
export const RouterLink = ({
	'aria-current': current,
	href,
	...props
}: LinkProps) => {
	const { pathname } = useLocation();
	const to = useResolvedPath(href).pathname;
	const marked = isCurrent(pathname, to) ? 'page' : undefined;

	return <Link aria-current={current ?? marked} to={href} {...props} />;
};
```

The link marks the current page by itself, which is what `AppShell`, `Tabs` and `Breadcrumb`
show; one the kit already marked (`aria-current`) is not asked to work it out. It is **one
element type either way**: a link that swapped components when it became the current page would
be remounted and drop the focus it was followed with.

An `href` that leaves the app (another origin, `mailto:`, `tel:`), has a `target` or a `download`
stays a plain anchor.

## Icons

```tsx
<Icon name='search' />                                          {/* decorative: aria-hidden */}
<Icon name='alert-triangle' size='sm' label='Needs attention' /> {/* role="img" + name */}
```

`IconName` is the union of the registry (`icon/icon.registry.ts`, 125 [lucide](https://lucide.dev)
shapes, ISC license): `ICON_NAMES` lists them. To add one, copy its shapes from lucide into the
registry, sorted. Sizes: `xs` 12 · `sm` 16 · `md` 20 (default) · `lg` 24. An icon takes the color
of its text. The kit has no logo of its own: `AppShell` draws the one the app gives it (`logo`).

## Components

Every component is documented in its source (JSDoc with an example) and drawn live in the catalog
(`/ui`). The tables say what each one is for and the props that matter; all of them take
`className` and spread the native props of their element.

Shared conventions:

- **Native controls** (`Input`, `Textarea`, `Select`, `Checkbox`, `Switch`, `InputPhone`) take
  the native props: `value` / `defaultValue` / `onChange`, `name`, `ref`.
- **Composite controls** (`RadioGroup`, `SegmentedControl`, `Rating`, `TimeGrid`, `PinInput`,
  `Slider`, `InputRut`, `InputAmount`, `DatePicker`, `TimePicker`, `Calendar`, `Combobox`,
  `PeoplePicker`, `SearchSelect`, `MultiSelect`, `Tabs`) take `value` / `defaultValue` /
  `onValueChange`, and send a normalized value with the form through `name`. A reset of their
  form puts them back to `defaultValue`.
- **A group of choices** (`RadioGroup`, `SegmentedControl`, `Rating`, `TimeGrid`) is a
  `fieldset role='radiogroup'` with `legend`, `hint`, `error` and `required`; inside a `Field`
  what it was not given comes from the Field (its label names the group, so no `legend`). A set
  of several `Checkbox` goes in a fieldset of its own, not in one `Field`.
- **`onChange` of a composite control built on an input** (`InputRut`, `InputAmount`,
  `DatePicker`, `TimePicker`, `Combobox`) is the event of that input: it hears what is typed or
  pasted in it, a date pasted whole included. What is picked in a panel or a list (a day,
  «Today», «Clear», a time, a result) changes the value without an event of the input:
  `onValueChange` hears every change, and is the one to follow the value with. The `onChange` of
  a `FileUpload` hears a file chosen, dropped or taken away.
- **Open state** is `open` / `onOpenChange` (dialogs are controlled; `DropdownMenu`, `Popover`,
  `Collapsible` and `Spoiler` also run uncontrolled with `defaultOpen`).
- **Motion**: what appears (a popup, a dialog, a toast) comes in and leaves with a short
  transition, and is gone from the page once it ends; with reduced motion (the person's choice
  in the settings, or the system's) nothing moves and it is gone at once. Spinners and progress
  bars keep running.
- **Toasts**: they slide in from their side with a subtle bounce, and are taken away with their
  button, with Escape while one has the focus, or dragged to their side. The app chooses once, as
  it starts: `configureToasts({ position, offset, motion: { animation, bounce, duration, travel } })`
  (`slide`, `pop`, `fade` or `none`; `bounce` from 0 to 1; `offset`, what they keep from the edges
  of the screen, a number or `{ x, y }`). `toast(text, { motion, draggable })` says it for one.
- **One mark in a list**: a list whose focus stays in its field (`SearchSelect`, `MultiSelect`,
  `Combobox`, `CommandPalette`, the suggestions of an `EditableGrid`) marks one option, the one
  Enter takes. The arrows and the pointer move the same mark: a tint, with the ring only when the
  keys put it there. A `MultiSelect` opened with a press starts with none.
- **Long lists**: the list of a `SearchSelect`, a `MultiSelect`, a `Combobox` or a
  `CommandPalette` with more than 100 options (and a `Tree` or a `TreeSelect` with more than 100
  rows in sight) draws the ones in sight and a few around them (the
  room of the rest kept, so the scroll is the whole list's); the option the keys are on and the
  heading of its group are always in the page, and each option drawn says its place
  (`aria-posinset`, `aria-setsize`). Every option is reached by the keys, the scroll and the
  search. Up to 100 they are all in the page, as any list.
- **Print**: a page printed from the app comes out as a document (`styles/print.css`, layer
  `ui.print`): white paper and black ink whatever the theme, no shell, no shadows, nothing sticky,
  a table with its head on every sheet. `data-print='hide'` keeps anything off the paper and
  `data-print='only'` shows it there alone; every component takes them, as any native prop.
- **Search**: every list that filters as one types (`SearchSelect`, `MultiSelect`, `Combobox` with
  local options, `TreeSelect`, `ColumnFilter`, `CommandPalette`) and `Highlight` compare the same
  way: each word of the search must be in the text, in any order, accents and case aside («perez
  juan» finds «Juan Pérez»).
- **Tones** are one vocabulary (`Tone`: `neutral`, `info`, `success`, `warning`, `danger`); a
  component adds `brand` or `primary` where it draws them and leaves out the ones that make no
  sense for it (a danger `InfoNote` is an `Alert`).
- **Texts** are those of the language (see [Language](#language)); a component takes `labels` to
  put some of its own over them (and `messages` for what is wrong).
- Inside a `Field` a control takes its label, hint, error and `required` from it.

Which one, where two look alike:

- **A short status:** `Badge` is a label in words («Pending»); `StatusDot` a state as a dot and
  its name, for a row or a list; `Indicator` a dot or a count over the corner of something else;
  `Chip` is not a status but a choice the person made and can remove.
- **Something that folds:** `Collapsible` is one section; `Accordion` several, one under the other;
  `Spoiler` cuts a long text at a height and offers «Show more».
- **A wait:** `Spinner` inside a control or a line; `Loading` for an area or a page;
  `LoadingOverlay` over content that reloads and stays in place; `Skeleton` for content whose shape
  is known before it arrives; `Progress` / `RingProgress` when how much is left is known.
- **Rows:** `Table` for a few fixed rows; `DataTable` for a list of items (sorting, filters, cards
  on a narrow screen); `DataGrid` is not a table but the label / value pairs of one record;
  `EditableGrid` to type or paste many rows.
- **Pages of a list:** `Pager` is the foot of a list (summary, page size, pages); `Pagination` only
  the pages.
- **Time:** `Timeline` is what happened, in order; `PeriodTimeline` periods of days on an axis;
  `ResourceSchedule` the day of several resources; `EventCalendar` the agenda of one subject by month or by week; `TimeGrid` the free times to choose one.

### Shell and page

| Component            | What it is                                                                                                                                                                                                                                                                                                                                                            | Main props                                                                                                                                                                                                                                                                                                               |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `UiProvider`         | The root of the kit: the preferences of the person, the language, the router link, `useDialogs()`, the toasts, the context menu and the tours                                                                                                                                                                                                                         | `link`, `locale`, `timeZone`, `currency`, `texts`                                                                                                                                                                                                                                                                        |
| `AppShell`           | Side bar as tall as the window, with the app at its head and the menu (folds to icons that say their name on hover and focus; a panel below 900 px, the page inert under it) the header (the name of the page, a search when the app gives one) and the content; skip link first; with `shortcuts`, Alt + 1 to 9 follow its links and holding Alt shows their numbers | `title`, `subtitle`, `logo`, `menu` (its items: `tile`, a color for the icon), `page`, `onSearch` (opens a `CommandPalette`), `utilities`, `pageKey`, `home`, `shortcuts`                                                                                                                                                |
| `UserMenu`           | The signed-in person at the end of the header, as a button that opens their menu                                                                                                                                                                                                                                                                                      | `name`, `detail`, `roleLabel`, `photo`, `labels`, children (`DropdownMenuItem`)                                                                                                                                                                                                                                          |
| `SettingsDialog`     | The settings window: categories in a side bar, their options in rows. Brings «Appearance» (theme, text size, language) and «Accessibility»; the app adds its own with `sections` (one with the id `appearance` or `accessibility` adds to that one), built with `SettingsGroup` and rows; `about` closes the list with «About»                                        | `open`, `onOpenChange`, `sections` (`id`, `label`, `icon`, `tile`, `description`, `content`), `about` (`name`, `description`, `version`, `environment`, `publishedAt`, `page`, `details`, `mark`), `defaultSection`, `target` (the option it goes to, by its name), `languages`, `labels`; row: `label`, `hint`, `group` |
| `TutorialsDialog`    | The window where a person searches for a tutorial of the app and picks it, with where they left each one (see «Tutorials»)                                                                                                                                                                                                                                            | `open`, `onOpenChange`, `load`, `current`, `go`, `storageKey`, `labels`, `tourLabels`                                                                                                                                                                                                                                    |
| `ShortcutsDialog`    | The list of the shortcuts of the app, opened with «?» too: those of the menu and its own; it lists, `useHotkeys` listens                                                                                                                                                                                                                                              | `open`, `onOpenChange`, `menu`, `items` (`label`, `keys`), `labels`                                                                                                                                                                                                                                                      |
| `Page`               | The body of a page: its blocks stacked with one gap, centered                                                                                                                                                                                                                                                                                                         | `narrow`                                                                                                                                                                                                                                                                                                                 |
| `PageHeader`         | The `<h1>` of a page with its trail, a line under it and its actions                                                                                                                                                                                                                                                                                                  | `title`, `meta`, `actions`, `breadcrumb`                                                                                                                                                                                                                                                                                 |
| `NavigationProgress` | A thin bar along the top while the app changes page; nothing for a navigation under 150 ms, completes and fades at its end                                                                                                                                                                                                                                            | `active`, `label`                                                                                                                                                                                                                                                                                                        |
| `Splitter`           | Two panes and a handle between them that resizes them (drag, arrows, Home/End, Enter folds); stacks below 640 px of its own width                                                                                                                                                                                                                                     | `start`, `end`, `orientation`, `defaultSize` / `size` / `onSizeChange` (%), `min`, `max`, `step`, `storageKey`, `labels`                                                                                                                                                                                                 |

#### Tutorials

A tutorial goes over the real page: it lights one part at a time, explains it or asks the person
to use it, and goes on by itself. It is data, a list of steps in a JSON file whose shape is
[`tutorials.schema.json`](components/tour/tutorials.schema.json); a part is any element with a
name in `data-tour` (the shell brings `side-menu` and `user-menu`).

```json
{
	"tutorials": [
		{
			"id": "find-order",
			"title": "Find an order",
			"icon": "search",
			"steps": [
				{
					"route": "/orders",
					"target": "order-search",
					"title": "The search",
					"text": "Type the **number** of the order.",
					"do": "type"
				},
				{
					"target": "order-list",
					"title": "The order",
					"text": "Open it from the list.",
					"do": "navigate"
				}
			]
		}
	]
}
```

- `do` is what the person does to go on: `click` it, `navigate` with it (to another page) or
  `type` in it. Without it the step explains, and the part cannot be pressed. It runs on real
  data: **never ask for something that saves**.
- `route` is the page of the step; the first step says its own, and a tutorial left halfway goes
  on from the last step that has one.
- A step may be in the dialog the step before opened, or in the page under it: the tour waits for
  what is loading and closes what is over the part. One whose part never shows says so and lets go
  on; with `optional` it is skipped (an empty list, a button not everybody has).
- `permission` leaves a tutorial or a step to whoever has it, as `PermissionProvider` says.
- `tutorialProblems()` tells what a file names and the app does not have: a spec that runs it on
  the tutorials of the app fails before a person finds out.

`startTour({ steps, current, go })` runs a tour without the window, and `stopTour()` leaves it. The
kit knows no router: `current()` says the address shown and `go(route)` goes to another.

### Actions and status

| Component           | What it is                                                                                                                                                                                                                                                                                                             | Main props                                                                                                                                                                                          |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Button`            | An action; with `href`, a link drawn as a button                                                                                                                                                                                                                                                                       | `variant` (`solid`, `outlined`, `ghost`, `filled`, `link`, `destructive`, `ghost-destructive`, `inverse`), `size`, `icon`, `iconEnd`, `iconOnly`, `loading`, `block`, `href`                        |
| `IconButton`        | The action of a row or a toolbar as its icon alone, ghost and small; its name is the tooltip of the kit, not the one of the browser                                                                                                                                                                                    | `icon`, `children` (a text), `side`; the rest, of `Button`                                                                                                                                          |
| `CopyButton`        | Copies a text to the clipboard and says whether it could (name, icon and a live region); round with its icon alone by default                                                                                                                                                                                          | `value`, `labels` (`copy`, `copied`, `failed`), `iconOnly`, `variant`, `size`, `timeout`, `onCopied`, `onError`                                                                                     |
| `CountdownButton`   | An action that waits before it can be taken again («Resend in 0:42» → «Resend code»): `aria-disabled` while it waits (the focus stays), a polite status when the wait starts and ends; pressing it runs `onClick` and waits again (a promise keeps it busy, a failure leaves it ready)                                 | `seconds`, `autoStart`, `onClick`, `onComplete`, `labels` (`waiting(time)`, `ready`), `variant`, `size`, `icon`                                                                                     |
| `CsvExportButton`   | Downloads rows as a CSV a spreadsheet of the locale opens as columns (`;` where the decimal mark is a comma, else `,`; UTF-8 with BOM); the rows given, or asked for when pressed (busy meanwhile)                                                                                                                     | `filename`, `columns` (`header`, `value`), `rows` (or a function), `options`, `onError`, `variant`, `size`                                                                                          |
| `ActionBar`         | The actions of a page or a form in one bar: the main ones at the end, the secondary ones at the start, a short status between them (announced politely); sticky at the bottom of what scrolls, its shadow only while content goes under it; stacks below 480 px of its own width                                       | `secondary`, `status`, `sticky`, `label`                                                                                                                                                            |
| `ButtonGroup`       | Buttons that belong together                                                                                                                                                                                                                                                                                           | `label`                                                                                                                                                                                             |
| `DropdownMenu`      | Secondary actions behind one button (`DropdownMenuItem`, `…Separator`, `…Group`)                                                                                                                                                                                                                                       | `label`, `icon`, `align`, `header`, `renderTrigger`; item: `onSelect`, `href`, `icon`, `tone`, `disabled`, `keepsOpen` (a «Show more» that shows more of the menu itself)                           |
| `showContextMenu()` | The menu of a right click, at the pointer or under the element a key asked it from: actions, groups, choices with their mark, rows of small choices (its host is mounted by `UiProvider`)                                                                                                                              | `showContextMenu(event, items, { label })`; item: `id`, `label`, `icon`, `leading`, `hint` (its shortcut), `checked`, `disabled`, `tone`, `onSelect`; `closeContextMenu()`                          |
| `Popover`           | A panel with any content that hangs from a button; not modal                                                                                                                                                                                                                                                           | `label`, `icon`, `align`, `variant`, `renderTrigger`, `open` / `defaultOpen` / `onOpenChange`                                                                                                       |
| `Tooltip`           | A hint on hover or keyboard focus that describes a control, drawn in the top layer; goes away on a press                                                                                                                                                                                                               | `content`, `side`, `arrow` (on by default), `describes` (`false` when it only repeats the name), `disabled`, `anchor` (what it hangs from, when not its control), `copy` (a text it offers to copy) |
| `HoverCard`         | A preview of what a link names, on hover or keyboard focus; never the only way to what it shows                                                                                                                                                                                                                        | `content`, `openDelay`, `closeDelay`, `side`, `align`, `disabled`, `openOnTap` (a tap of a touch screen opens it too: for a button, not a link)                                                     |
| `SegmentedControl`  | Two to four options as joined buttons, one always chosen (native radios)                                                                                                                                                                                                                                               | `legend`, `hint`, `error`, `required`, `options` (`label`, `value`, `icon`), `value`, `onValueChange`, `name`, `size`                                                                               |
| `Badge`             | A short status                                                                                                                                                                                                                                                                                                         | `tone`, `dot`, `size`                                                                                                                                                                               |
| `BadgeList`         | Texts as badges in a row that wraps; past `max` the rest is one «+N» that names them in its tooltip                                                                                                                                                                                                                    | `items`, `max`, `empty`, `size`, `tone`                                                                                                                                                             |
| `Indicator`         | A dot or a count over the corner of what it wraps (an icon button, an `Avatar`); its meaning said in words                                                                                                                                                                                                             | `label` (required), `count`, `max`, `showZero`, `tone`, `position`, `disabled`                                                                                                                      |
| `StatusDot`         | A state as a dot and its name                                                                                                                                                                                                                                                                                          | `tone` (any `Tone`, `neutral` by default), `label`, `pulse`                                                                                                                                         |
| `IconTile`          | An icon in white on a tile of a color (`ICON_TILE_COLORS`), or in the color on a tint of it (`soft`, as the menus), as decoration: `tile` in an item of `AppShell` or a section of `SettingsDialog`, the tone of a question                                                                                            | `icon`, `color`, `size` (`sm`, `md`, `lg`), `variant` (`solid`, `soft`)                                                                                                                             |
| `Chip`              | A choice already made, removable                                                                                                                                                                                                                                                                                       | `count`, `onRemove`, `labels`                                                                                                                                                                       |
| `Avatar`            | A person: initials, the photo over them                                                                                                                                                                                                                                                                                | `name`, `src`, `size`                                                                                                                                                                               |
| `Spinner`           | Something loading (`role='status'`): `variant` is one of the seven of `SPINNER_VARIANTS` (`core` by default)                                                                                                                                                                                                           | `label`, `showLabel`, `block`, `size` (`sm`, `md`, `lg`), `tone` (`brand`, `current`), `variant`                                                                                                    |
| `Loading`           | An area or a page that loads: a drawing (`variant`, the same seven, `drops` by default; `mark` puts the logo of the app there, a light going around it) and what loads in words; the text changes when the wait grows long. A `Spinner` for a short wait inside a control, a `LoadingOverlay` for content that reloads | `label`, `messages`, `showLabel`, `size` (`md`, `lg`), `variant`, `mark`, `fill` (`screen`, `page`: in the middle of that height)                                                                   |
| `LoadingOverlay`    | An area that reloads: a veil with a spinner over its content, kept in place and out of reach (`inert`, `aria-busy`)                                                                                                                                                                                                    | `visible`, `label`                                                                                                                                                                                  |
| `AsyncSection`      | An area that depends on data: a loader, the error with «Retry», an empty state, and its content only once the data is there; `aria-busy` while it loads                                                                                                                                                                | `isLoading`, `error`, `isEmpty` or `status`, `onRetry`, `loader` (`brand`, `spinner`, `skeleton`), `fallback`, `empty`, `labels`                                                                    |
| `Skeleton`          | The shape of content that is loading                                                                                                                                                                                                                                                                                   | `width`, `height`                                                                                                                                                                                   |
| `Progress`          | How far a task is                                                                                                                                                                                                                                                                                                      | `value`, `max`, `label`, `tone` (`brand`, `success`, `warning`, `danger`)                                                                                                                           |
| `RingProgress`      | A share as a ring, its figure in the center (a KPI)                                                                                                                                                                                                                                                                    | `label`, `value`, `max`, `size` (`sm`, `md`, `lg`), `thickness`, `tone`, children (the center)                                                                                                      |
| `Separator`         | A line between groups                                                                                                                                                                                                                                                                                                  | `orientation`, `decorative`                                                                                                                                                                         |

### Fields

| Component                       | What it is                                                                                                                                                                                                                                                                                                                                                                                                                 | Main props                                                                                                                                                                                                                                                                                                         |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Field`                         | A labelled control with its hint and its error, tied for assistive technology                                                                                                                                                                                                                                                                                                                                              | `label`, `hint`, `error`, `required`, `optional`                                                                                                                                                                                                                                                                   |
| `Label`                         | The label of a control used without `Field`                                                                                                                                                                                                                                                                                                                                                                                | `required`, `optional`, `labels`                                                                                                                                                                                                                                                                                   |
| `Input`                         | Free text in one line                                                                                                                                                                                                                                                                                                                                                                                                      | native, `size`, `clearable` (a «Clear» cross while it has text), `labels`                                                                                                                                                                                                                                          |
| `PasswordInput`                 | A password: the text control with a toggle inside it that shows what was typed («Show password», `aria-pressed`; the pointer leaves the focus and the caret in the field) and a polite line while Caps Lock is on; the value lives in the input alone                                                                                                                                                                      | native, `autoComplete` (`current-password`), `size`, `labels`                                                                                                                                                                                                                                                      |
| `Textarea`                      | Free text in several lines                                                                                                                                                                                                                                                                                                                                                                                                 | native, `size`                                                                                                                                                                                                                                                                                                     |
| `Select`                        | One of a few known options: the native select, its list drawn by the kit where the browser allows                                                                                                                                                                                                                                                                                                                          | `options` (an item with its own `options` is a group), `placeholder`, `size`, `truncate` (one line, for a select in a row with other controls), `badge` on an option or the `placeholder` (`{ text, tone }`, a short code ahead of the label), `compact` (closed, only the badge chosen; the label in its tooltip) |
| `SearchSelect`                  | One option of a long known list, with a search box; groups are only headings                                                                                                                                                                                                                                                                                                                                               | `options`, `value`, `onValueChange(value)`, `name`, `placeholder`, `clearable`, `labels`                                                                                                                                                                                                                           |
| `MultiSelect`                   | Several options at once; closed, a one-line summary and a counter; groups select nothing                                                                                                                                                                                                                                                                                                                                   | `options`, `value`, `onValueChange(values)`, `name` (one value each), `searchable`, `placeholder`, `clearable` (on by default: «Clear» in its foot), `labels`, `badge` on an option or the `placeholder`, `compact` (closed, the badges picked, at most three and a «+N»; the labels in its tooltip)               |
| `TagsInput`                     | Free texts as tags: Enter or a comma adds, a pasted list adds each, a duplicate or an invalid one is refused with why                                                                                                                                                                                                                                                                                                      | `value` / `defaultValue`, `onValueChange(tags)`, `name`, `validate`, `maxTags`, `labels`, `messages`                                                                                                                                                                                                               |
| `TreeSelect`                    | A node of a hierarchy picked in a field: the kit's `Tree` under it, a search that keeps the matches with what is above them (↓ or Enter go to the first); one node with nothing under it (`pickParents`: any), or several with boxes                                                                                                                                                                                       | `nodes`, `value` / `defaultValue`, `onValueChange`, `checkable`, `pickParents`, `searchable`, `loadChildren`, `clearable`, `name`, `placeholder`, `labels`                                                                                                                                                         |
| `Checkbox`                      | A yes / no that waits for a submit                                                                                                                                                                                                                                                                                                                                                                                         | children (its name; optional inside a `Field`), `description`, `size`                                                                                                                                                                                                                                              |
| `Switch`                        | A setting that applies at once                                                                                                                                                                                                                                                                                                                                                                                             | children (its name), `description`, `stateLabels`                                                                                                                                                                                                                                                                  |
| `RadioGroup`                    | One of a few options, all in view                                                                                                                                                                                                                                                                                                                                                                                          | `legend`, `hint`, `error`, `required`, `options`, `variant='cards'`, `orientation`, `size`, `value` / `defaultValue`, `onValueChange`, `name`                                                                                                                                                                      |
| `InputPhone`                    | A phone number; a `prefix` (the code of a country) is shown and never typed                                                                                                                                                                                                                                                                                                                                                | native, `prefix`                                                                                                                                                                                                                                                                                                   |
| `InputAmount`                   | Money as the locale writes it, with the decimals of its currency; the form gets the clean number                                                                                                                                                                                                                                                                                                                           | `value`, `onValueChange(amount)` (a number, or `null`), `currency`, `min`, `max`, `messages`, `name`                                                                                                                                                                                                               |
| `DatePicker`                    | A date typed as the locale writes one (masked) or picked in a calendar; value is ISO `YYYY-MM-DD`                                                                                                                                                                                                                                                                                                                          | `min`, `max`, `onValueChange(iso)`, `labels`, `messages`                                                                                                                                                                                                                                                           |
| `DateRangePicker`               | Two dates as the locale writes them, typed or picked in a range calendar; frequent periods whole; value `{ start, end }` ISO                                                                                                                                                                                                                                                                                               | `startName`, `endName`, `min`, `max`, `presets` (`useDateRangePresets()`), `onValueChange(range)`, `onSettle(range)` (never for a half typed one), `messages`                                                                                                                                                      |
| `PeriodFilter`                  | The period of a list among its filters: frequent periods from the day of the app, the one read for none in the field and never sent, told once, whole or cleared; two columns of a `FilterBar`                                                                                                                                                                                                                             | `today`, `whenEmpty`, `value`, `onValueChange(range)`, `startName`, `endName`, `presets`; `isHalfPeriod()`                                                                                                                                                                                                         |
| `DateTimePicker`                | A date as the locale writes it plus `hh:mm` (24 h), the calendar with the hours beside it; value `YYYY-MM-DDTHH:mm`                                                                                                                                                                                                                                                                                                        | `min`, `max`, `minuteStep`, `name`, `messages`                                                                                                                                                                                                                                                                     |
| `MonthPicker`, `YearPicker`     | A month (in the order and separator of the locale's date) or a year, typed or picked in a grid; value `YYYY-MM` / `YYYY`                                                                                                                                                                                                                                                                                                   | `min`, `max`, `name`, `messages`, `onValueChange`                                                                                                                                                                                                                                                                  |
| `TimeGrid`                      | The times of an agenda as native radios; a taken one is crossed out and said as taken                                                                                                                                                                                                                                                                                                                                      | `legend`, `start`, `end`, `interval`, `slots`, `unavailable`, `value`, `name`, `required`                                                                                                                                                                                                                          |
| `ColorPicker`                   | Any color, chosen by eye: an area of saturation and brightness, a bar of hues, its code, colors at hand and the dropper of the browser where there is one. Not a form field: the app keeps the value                                                                                                                                                                                                                       | `value` (`#rrggbb`), `onValueChange`, `swatches`, `recent`; `parseHex()` reads a typed code                                                                                                                                                                                                                        |
| `IconPicker`                    | An icon of the kit for something of the person: searched by its name or what it is about, in a category, in a grid that is one Tab stop                                                                                                                                                                                                                                                                                    | `value` (`IconName` or `''`), `onValueChange`, `automatic` (its name; gives `''`)                                                                                                                                                                                                                                  |
| `NumberInput`                   | A number with decimals, a unit and limits (a measure, a dose): the locale's decimal separator (a comma or a dot typed is taken as it), ↑↓ / PageUp/PageDown / Home/End step it; out of its limits it says so and stops the form, never changed                                                                                                                                                                             | `value`, `onValueChange(number \| null)`, `decimals`, `min`, `max`, `step`, `unit`, `unitLabel`, `stepper`, `name`, `messages`, `labels`                                                                                                                                                                           |
| `Slider`                        | A value on a scale (pain 0–10, a score): the native range drawn by the kit, its marks named under the track                                                                                                                                                                                                                                                                                                                | `min`, `max`, `step`, `value` / `defaultValue`, `onValueChange`, `marks`, `formatValue`, `showValue`, `name`, `size`; `range`: two thumbs that never cross, value `[start, end]`, `minDistance`, `startName` / `endName`, `labels` («From», «To»)                                                                  |
| `PinInput`                      | A short code: a box per character, a paste or the one-time code filling them all; inside a Field the group takes its label                                                                                                                                                                                                                                                                                                 | `length`, `type`, `mask`, `name`, `required`, `onComplete`, `size` (boxes of 36, 42 or 48 px), `labels`, `messages`                                                                                                                                                                                                |
| `Rating`                        | A score of a few stars (native radios); `readOnly` shows one, decimals included                                                                                                                                                                                                                                                                                                                                            | `legend`, `max`, `value` / `defaultValue`, `onValueChange`, `valueLabels`, `name`, `required`, `readOnly`, `hint`, `error`, `size`, `labels`; `onValueChange(null)` when the chosen star is pressed again (not when `required`) or a reset empties it                                                              |
| `TimePicker`                    | A time typed (`hh:mm`, 24 hours, masked) or picked in a panel: two columns, a list of times or a clock face; value is `HH:mm`                                                                                                                                                                                                                                                                                              | `picker` (`columns`, `list`, `clock`), `minuteStep`, `interval`, `min`, `max`, `onValueChange(time)`, `messages`                                                                                                                                                                                                   |
| `Calendar`                      | A month to pick a day in, fully keyboard navigable; `mode='range'` picks a period (first day the start, second the end)                                                                                                                                                                                                                                                                                                    | `min`, `max`, `onValueChange(iso)`, `focusOnMount`, `mode`, `range` / `defaultRange`, `onRangeChange({ start, end })`                                                                                                                                                                                              |
| `MonthCalendar`, `YearCalendar` | A year to pick a month in, a decade to pick a year in: rows of three, the keys of `Calendar` one level up                                                                                                                                                                                                                                                                                                                  | `value` / `defaultValue`, `onValueChange`, `min`, `max`, `focusOnMount`, `labels`                                                                                                                                                                                                                                  |
| `Combobox`                      | A search box that finds one of many (remote or local), late answers discarded                                                                                                                                                                                                                                                                                                                                              | `search(query, signal)`, `getLabel`, `getKey`, `renderOption`, `minLength`, `delay`, `clearOnPick`, `clearable`, `labels`                                                                                                                                                                                          |
| `PeoplePicker`                  | A `Combobox` of people: initials, name with the match marked, email and a `detail`                                                                                                                                                                                                                                                                                                                                         | `search`, `getKey`, `clearOnPick`                                                                                                                                                                                                                                                                                  |
| `InputRut`                      | A Chilean RUT (an identifier of Chile, kept for apps of that country): formats while typing, checks the digit on blur                                                                                                                                                                                                                                                                                                      | `onValueChange(rut, status)`, `messages`                                                                                                                                                                                                                                                                           |
| `FileUpload`                    | One file asked for: what document, its requirements, the file chosen; drop is a shortcut With `multiple`, several: a list with sizes, each removable, the refused ones said with why                                                                                                                                                                                                                                       | `label` (left out inside a `Field`), `requirements`, `accept`, `maxSize` (bytes), `required`, `error`, `progress` (0–100), `onValueChange(file)`; `multiple`: `maxFiles`, `maxSize`, `getProgress(file)`, `onValueChange(files)`                                                                                   |
| `SignaturePad`                  | A signature drawn with a pen, a finger or a mouse (smooth lines, «Undo», «Clear») or typed with the keyboard; a PNG data URL, drawn at the screen's pixel ratio and kept when the pad resizes                                                                                                                                                                                                                              | `onChange(dataUrl \| null)`, `name`, `required`, `height`, `inkWidth`, `disabled`, `labels`                                                                                                                                                                                                                        |
| `Repeater`                      | A list of items of one shape the person adds and removes (contacts, witnesses): a group per row named by its place («Contact 2») with its «Remove», «Add» below; the focus goes to the first field of a row added, to the row that took the place of one removed; `confirmRemove` asks first (UiProvider); `reorderable` adds «Move up» / «Move down» per row (the focus stays on the button, the new place said politely) | `items`, `onValueChange`, `renderItem(item, { index, label, update, remove })`, `createItem`, `getKey`, `min`, `max`, `confirmRemove`, `reorderable`, `empty`, `label`, `labels`                                                                                                                                   |
| `FilterBar`                     | The filters of a list as a form; with `autoSubmit` they apply by themselves. Under `foldBelow` px of its own width the fields fold behind «Filters (2)», which opens them in a `Drawer` with «Clear» and «Apply»                                                                                                                                                                                                           | `onSubmit(formData)`, `autoSubmit`, `delay`, `layout`, `activeCount`, `foldBelow` (480; `0` never), `labels`, `end` (after the fields: the rest of the last row, at the right)                                                                                                                                     |
| `FilterGroup`                   | Filters of a bar that go together, under a small title; the bar gives its groups 1, 3 or 6 columns that line up, plain or in boxes (`groupVariant`). Without a `title` it is a ghost: it draws nothing and keeps its fields in line with those of the groups. Optional: fields may also go loose                                                                                                                           |
| `FilterPanel`                   | A `FilterBar` in its own `Card`; its `end` holds a note and «Clear filters» / «Apply filters» (the actions on every filter), at the right of the rest of the last row of fields, or of a row of their own when they do not fit there. Clear is disabled while no filter is active                                                                                                                                          | `onClear(form)`, `clearDisplay` (`icon` default, `icon-text`, `text`), `showApply` (`!autoSubmit`), `footer`, `labels` (+ `clearAll`, `applyAll`); the rest of `FilterBar`                                                                                                                                         |
| `FilterChips`                   | One filter as a row of chips with counts                                                                                                                                                                                                                                                                                                                                                                                   | `label`, `options`, `value`, `onValueChange`, `labels`                                                                                                                                                                                                                                                             |

### Content and feedback

| Component        | What it is                                                                                                                                                                                                                                                                                   | Main props                                                                                                                                                                                                                                                                                                                              |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Card`           | A surface for one subject                                                                                                                                                                                                                                                                    | `title`, `description`, `label`, `actions`, `footer`, `elevation`                                                                                                                                                                                                                                                                       |
| `GroupHeader`    | The title of a group of fields or cards                                                                                                                                                                                                                                                      | `title`, `context`, `action`, `icon`, `highlighted`                                                                                                                                                                                                                                                                                     |
| `Collapsible`    | A section that folds (`<details>`)                                                                                                                                                                                                                                                           | `title`, `summary`, `defaultOpen`, `open`, `onOpenChange`                                                                                                                                                                                                                                                                               |
| `Spoiler`        | A long text shown up to a height, «Show more» for the rest; no toggle while it fits                                                                                                                                                                                                          | `maxHeight`, `open` / `defaultOpen` / `onOpenChange`, `labels`                                                                                                                                                                                                                                                                          |
| `Accordion`      | Sections that fold, one under the other (`AccordionItem`)                                                                                                                                                                                                                                    | `type` (`single`, `multiple`), `value`, `onValueChange`; item: `value`, `title`, `summary`                                                                                                                                                                                                                                              |
| `DataGrid`       | The pairs of a record: label over value                                                                                                                                                                                                                                                      | `entries`, `labels` (`yes`, `no`, `empty`)                                                                                                                                                                                                                                                                                              |
| `KpiRow`         | A row of figures                                                                                                                                                                                                                                                                             | `items` (`badgeTone`: any `Tone`), `labels`                                                                                                                                                                                                                                                                                             |
| `TileCard`       | One item of a list as a card: a tile at its side with what places it (a bed, a room, an hour), its title, state, a line, a few data and one action; the whole card leads through its title. `TileCardGrid` lays them out in as many columns as fit                                           | `tile` (`label`, `value`, `long`), `title`, `status`, `description`, `meta`, `detail` (its data whole, beside the card on hover or focus), `copy`, `action`, `href` / `onClick`, `tone`, `filled`                                                                                                                                       |
| `Timeline`       | What happened, in order                                                                                                                                                                                                                                                                      | `items`                                                                                                                                                                                                                                                                                                                                 |
| `PeriodTimeline` | Periods on a line of days (sick leaves, rests): a bar each, an open one to the edge, overlaps in rows, a «Today» mark, the dates and days in a tooltip; a list of buttons for assistive technology                                                                                           | `label`, `periods` (`id`, `label`, `start`, `end`, `tone`, `detail`), `today`, `from`, `to`, `onPeriodSelect`, `empty`, `labels`                                                                                                                                                                                                        |
| `BarChart`       | Figures by category as bars in SVG: series side by side or `stacked`, vertical or `horizontal`; an image with its data in a table for assistive technology, a tooltip per bar on hover and with the keys                                                                                     | `label`, `categories`, `series` (`label`, `values`, `color`), `stacked`, `orientation`, `showValues`, `formatValue`, `height`, `legend`, `labels`                                                                                                                                                                                       |
| `DonutChart`     | The parts of a whole as a ring, the total (or what it is given) in its centre, every part in its legend                                                                                                                                                                                      | `label`, `items` (`label`, `value`, `color`), `centerValue`, `centerLabel`, `formatValue`, `thickness`, `legend`, `labels`                                                                                                                                                                                                              |
| `LineChart`      | Figures along an ordered axis as lines in SVG: one or several series told apart by marker and dash as well as colour, `null` breaks the line, `area` fills under it, `reference` draws a range or a limit; an image with its data in a table, a tooltip per point on hover and with the keys | `label`, `categories`, `series` (`label`, `values`, `color`), `area`, `fit`, `reference` (`from`, `to`, `label`), `formatValue`, `height`, `legend`, `labels`                                                                                                                                                                           |
| `Sparkline`      | A trend at a glance for a table cell or a KPI: a line with no axes, an image that says its first, last, lowest and highest value                                                                                                                                                             | `label`, `values`, `size`, `tone`, `dot`, `formatValue`, `labels`                                                                                                                                                                                                                                                                       |
| `Legend`         | What the colours of a chart, a calendar or a map mean: swatches and names, the chart palette by default                                                                                                                                                                                      | `label`, `items` (`label`, `color`, `value`, `shape`), `orientation`                                                                                                                                                                                                                                                                    |
| `PatientBanner`  | The patient of a clinical screen: name, identity document to copy, age from the birth date, sex, coverage, episode and alerts; sticks to the top of what scrolls and folds to one line there                                                                                                 | `name`, `documentNumber`, `formatDocument`, `birthDate`, `sex`, `insurance`, `episode`, `details`, `flags` (typed clinical alerts: `kind`, `label`, `severity`, `detail`; ordered by severity, the deceased one first, «+N» when folded), `alerts` (the screen's own marks), `actions`, `photo`, `sticky`, `compact`, `today`, `labels` |
| `ImportPreview`  | A file to import before importing it: rows and columns, the columns found, missing and unexpected, a sample of rows and the app's errors, capped with «… and N more»; `data-state` `ready` or `invalid`                                                                                      | `columns` (a text or `name`, `required`), `headers`, `rows`, `errors` (`row`, `column`, `message`), `totalErrors`, `maxErrors`, `sampleSize`, `labels`                                                                                                                                                                                  |
| `Alert`          | A message in the page; `danger` is announced at once                                                                                                                                                                                                                                         | `tone`, `title`, `actions`, `onClose`, `labels`                                                                                                                                                                                                                                                                                         |
| `ErrorAlert`     | The alert of an action that failed, from the error thrown                                                                                                                                                                                                                                    | `error`, `title`                                                                                                                                                                                                                                                                                                                        |
| `InfoNote`       | A quiet note next to what it explains                                                                                                                                                                                                                                                        | `tone`, `title`, `icon`                                                                                                                                                                                                                                                                                                                 |
| `EmptyState`     | A list without items: why, and what to do                                                                                                                                                                                                                                                    | `title`, `action`, `icon`, `compact`                                                                                                                                                                                                                                                                                                    |
| `Highlight`      | A text with the words of a search marked                                                                                                                                                                                                                                                     | `text`, `query`                                                                                                                                                                                                                                                                                                                         |
| `Kbd`            | A key of the keyboard; with `keys`, a combination (`mod` is ⌘ on Apple, Ctrl elsewhere)                                                                                                                                                                                                      | `keys`, `labels`                                                                                                                                                                                                                                                                                                                        |
| `VisuallyHidden` | Text for assistive technology only                                                                                                                                                                                                                                                           | —                                                                                                                                                                                                                                                                                                                                       |

### Dialogs and notices

| API                           | What it is                                                                                                                                                                                                                                                                                            | Main props                                                                                                                                                        |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Dialog`                      | A modal over the page (native `<dialog>`: focus trapped, Escape, focus back)                                                                                                                                                                                                                          | `open`, `onOpenChange`, `title`, `description`, `footer`, `size`, `locked`, `labels`                                                                              |
| `FormDialog`                  | A dialog with a form that saves: locked while pending, the error shown inside; with `isDirty` it asks before dropping the changes (UiProvider), with `load` its fields wait for their data                                                                                                            | `onSubmit(formData, form)`, `submitLabel`, `isDirty`, `load` (`isLoading`, `error`, `onRetry`), `labels`                                                          |
| `useUnsavedChanges()`         | Keeps unsaved changes from being lost: the browser asks before the tab closes or reloads while dirty, and `confirmLeave()` asks with the question of `FormDialog` (UiProvider); the kit does not know the router, so a page uses the app's `useUnsavedChangesGuard(isDirty)` (`src/app/layouts/app/`) | `useUnsavedChanges(isDirty, { labels })` → `confirmLeave(): Promise<boolean>`                                                                                     |
| `AlertDialog`, `useConfirm()` | A question before something that cannot be undone; `notice` for something to read, `requireText` for a text to type first                                                                                                                                                                             | `await confirm({ title, message, confirmLabel, tone, requireText, labels })`; `tone` (`neutral` by default, with no icon; `info`, `success`, `warning`, `danger`) |
| `useDialogs()`                | The questions an app asks with one call, each a promise: `alert`, `confirm`, `choose`, `prompt` (one at a time)                                                                                                                                                                                       | `await choose({ title, options })` → the value or `undefined`; `await prompt({ title, label, required, validate })` → the text or `undefined`                     |
| `ChoiceDialog`                | One of several answers: a row of buttons, or a list when they explain themselves                                                                                                                                                                                                                      | `options` (`value`, `label`, `description`, `icon`, `tone`), `onChoose`, `labels`                                                                                 |
| `PromptDialog`                | Asks for one text, said to be missing or wrong under its field                                                                                                                                                                                                                                        | `label`, `required`, `multiline`, `validate`, `onSubmit(text)`, `labels`                                                                                          |
| `Drawer`                      | A secondary task beside the page                                                                                                                                                                                                                                                                      | `open`, `onOpenChange`, `title`, `footer`, `side`, `size`, `labels`                                                                                               |
| `IdleWarning`, `useIdle()`    | The warning before a session ends by inactivity: an alert dialog with a countdown, «Stay signed in» / «Sign out»; the tabs of the app count together                                                                                                                                                  | `timeout`, `warnBefore`, `onTimeout`, `onSignOut`, `disabled`, `channel`, `labels`; `useIdle()` → `isWarning`, `remaining`, `stay()`, `end()`                     |
| `toast()`, `dismissToast()`   | A short notice that goes by itself (`Toaster` is mounted by `UiProvider`)                                                                                                                                                                                                                             | `toast(message, { tone, description, duration, motion, draggable })`, `configureToasts({ position, offset, motion })`                                             |

### Navigation and tables

| Component                     | What it is                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Main props                                                                                                                                                                                                                                                                                                                                                                            |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Tabs`                        | Views of one subject (`TabsList`, `Tab`, `TabsPanel`)                                                                                                                                                                                                                                                                                                                                                                                                                                                            | `value`, `defaultValue`, `onValueChange`, `variant`                                                                                                                                                                                                                                                                                                                                   |
| `Breadcrumb`                  | The trail to the current page                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | `items`                                                                                                                                                                                                                                                                                                                                                                               |
| `CommandPalette`              | A search over the pages and actions of the app, opened with Ctrl + K (⌘ K) from anywhere: results under their headings, matches marked; Enter goes (`href`) or runs (`onSelect`)                                                                                                                                                                                                                                                                                                                                 | `actions` (`leading`: an avatar in the place of the icon), `open` / `defaultOpen` / `onOpenChange`, `hotkey`, `labels`                                                                                                                                                                                                                                                                |
| `Stepper`                     | The steps of a process, the current one said in words; a step with `onSelect` is a button that goes to it                                                                                                                                                                                                                                                                                                                                                                                                        | `steps` (`title`, `description`, `state`, `onSelect`), `current`, `orientation`, `compact` (by itself under 480 px of its container: it is an inline-size container, so it sits in a block, not in a row that shrinks to fit)                                                                                                                                                         |
| `Wizard`                      | A process in steps: the Stepper, the step with its heading (it takes the focus at each change), and an ActionBar with «Back» / «Next» / «Submit»; one form whose steps stay mounted; `allowStepJump` makes the steps of the Stepper buttons (back to any, forward to one reached, through the checks on the way)                                                                                                                                                                                                 | `steps` (`title`, `content`, `description`, `state`, `onNext(data)`: `false` stays), `onSubmit(data)`, `step` / `defaultStep` / `onStepChange`, `allowStepJump`, `secondary`, `status`, `labels`                                                                                                                                                                                      |
| `FormSections`, `FormSection` | A long form in sections: a card each, or with `variant='box'` boxes with the title on their line, which go inside one `Card` that holds the whole form (they have no surface of their own; never on the page nor mixed with cards). `showNav` adds an index (`SectionNav`), `showStatus` says how each section is from the validity of its controls; both off by default. `useSectionStatus(ids)` gives the same status to a page with its own layout                                                            |
| `SectionNav`                  | Shortcuts to the sections of a long form: links to their ids, the one being read marked as it scrolls, the state of each drawn and said; a link scrolls smoothly (at once with reduced motion) and focuses its section; sticky, a row of chips up to 900 px (always with `placement='top'`); `hints` and `summary` say what is missing                                                                                                                                                                           | `items` (`id`, `label`, `state`: `complete`, `error`, `disabled`), `label`, `labels`                                                                                                                                                                                                                                                                                                  |
| `Tree`                        | A hierarchy that opens in place, with the keys of a tree; one node selected, or boxes checked with a parent in part; children loaded the first time a node opens                                                                                                                                                                                                                                                                                                                                                 | `label`, `nodes`, `selectable` / `value`, `leavesOnly`, `checkable` / `checked`, `expanded`, `loadChildren(node, signal)`, `renderLabel`, `labels`                                                                                                                                                                                                                                    |
| `Pagination`                  | Pages of a list, by number                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | `page`, `pages`, `onPageChange` or `href`, `edges`, `brief`                                                                                                                                                                                                                                                                                                                           |
| `Pager`                       | Pagination with the range shown, the page size and a jump                                                                                                                                                                                                                                                                                                                                                                                                                                                        | `page`, `pages`, `total`, `size`, `sizes`, `onPageChange`, `onSizeChange`, `jump`, `noun`                                                                                                                                                                                                                                                                                             |
| `Table`                       | A plain table with the kit's look                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | native                                                                                                                                                                                                                                                                                                                                                                                |
| `DataTable`                   | A table from data: sortable columns, row actions, cards on a narrow screen; says that it loads (skeleton rows, or its rows kept out of reach) or failed (with «Retry»), selects rows with a bar of bulk actions, and lets the person hide columns and choose the density                                                                                                                                                                                                                                         | `caption`, `columns` (each may take a `filter`; `hideable: false`), `rows`, `getRowId`, `sort`, `onSortChange`, `onRowOpen`, `empty`, `toolbar`, `footer`, `status` + `error` + `onRetry`, `selectable` + `selected` / `onSelectedChange` + `bulkActions` (`isRowSelectable`, `getRowLabel`), `columnMenu` + `hiddenColumns` + `density` (each controllable) + `storageKey`, `labels` |
| `ColumnFilter`                | The filter of a column, as a spreadsheet has it: a button by its title, a panel with a search, the values to check, «Select all», «Clear» and «Apply»; the button counts what is chosen. In a `DataTable`, a column's `filter`                                                                                                                                                                                                                                                                                   | `label`, `options` (`columnValues(rows, read)`), `value` (empty: no filter), `onValueChange`, `align`, `labels`                                                                                                                                                                                                                                                                       |
| `ResourceSchedule`            | A schedule of resources (operating rooms, boxes): a column each, the hours down the side, the blocks by their times (overlaps share the width), a «now» line, day and week views (a week from Monday), a card per block on hover, focus or tap, and the legend of its categories                                                                                                                                                                                                                                 | `resources`, `blocks` (`resourceId`, `date`, `start`, `end`, `title`, `detail`, `category`, `card`), `categories`, `date`, `view`, `days`, `start`, `end`, `step`, `hourHeight`, `now`, `onBlockOpen`, `empty`, `labels`                                                                                                                                                              |
| `EventCalendar`               | An agenda of events (appointments, shifts, leaves) by month or by week, with its toolbar (previous, next, «Today», the period in words, month / week): a month of six weeks with the events of each day (bars across the days of a long one, «+n more» for the rest), a week by the hour (overlaps share the width, the all-day ones on top, a «now» line); the days are a grid with one Tab stop, each event a button; narrow, the month shows dots and the list of the anchored day, the week scrolls sideways | `events` (`id`, `title`, `start`, `end`, `allDay`, `tone`, `description`), `view` / `defaultView` / `onViewChange`, `date` / `defaultDate` / `onDateChange`, `onEventOpen`, `onSlotSelect`, `dayStart`, `dayEnd`, `maxEvents`, `min`, `max`, `now`, `labels`                                                                                                                          |
| `EditableGrid`                | Rows to type or paste, as a spreadsheet: selection, clipboard, undo, fill, lookups and suggestions (`useEditableGrid()` reads and loads them)                                                                                                                                                                                                                                                                                                                                                                    | `columns`, `label`, `grid`, `defaultRows`, `lookup`, `maxRows`, `emptyRows`, `addCount`, `help`, `labels`, `onRowsChange(count)`                                                                                                                                                                                                                                                      |

### Functions

Every format takes an optional `locale` last (see [Language](#language)).

| Module      | Exports                                                                                                                                                                                                                                                                                                  |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Language    | `useLocale()`, `setLocale`, `getLocale`, `configureLocale`, `DEFAULT_LOCALE`, `DEFAULT_CURRENCY`, `LOCALE_STORAGE_KEY`; `useTexts()`, `UI_TEXTS_EN`, `UI_TEXTS_ES`, `UiTexts`, `UiTextsOverride`                                                                                                         |
| Dates       | `formatDate`, `formatTime`, `formatDateTime`, `formatRelative`                                                                                                                                                                                                                                           |
| ISO dates   | `todayIso`, `toIsoDate`, `isoDateParts`, `displayIsoDate`, `parseTypedDate`, `maskTypedDate`, `maskPastedDate`, `datePattern`, `DATE_DIGITS`, `addDays`, `addMonths`, `weekdayOf`, `firstWeekday`, `spokenDate`, `clampIsoDate`, `monthNames`, `weekdayNames`                                            |
| Times       | `toTime`, `timeParts`, `parseTypedTime`, `maskTypedTime`, `TIME_DIGITS`, `nowTime`, `timeSlots`, `isTimeWithin`, `clampTime`                                                                                                                                                                             |
| Amounts     | `maskAmount`, `parseAmount`, `formatAmount`, `isAmountText`, `amountShape`, `AMOUNT_MAX_DIGITS`                                                                                                                                                                                                          |
| Names, more | `shortName`, `initials`, `formatNumber`                                                                                                                                                                                                                                                                  |
| RUT (Chile) | `formatRut`, `normalizeRut`, `maskRut`, `RUT_MAX_LENGTH`, `rutStatus`, `cleanRut`, `checkDigit`                                                                                                                                                                                                          |
| Preferences | `useTheme()` (theme, pure black, accent, contrast, motion, text size, links, what the system asks), `ACCENTS`, `THEMES`, the `*_STORAGE_KEY`s                                                                                                                                                            |
| Shortcuts   | `useHotkeys([{ keys: 'mod+k', onPress }])` (shortcuts of the page while the component is on it; `mod` is ⌘ on Apple and Ctrl elsewhere; never from a field being typed in unless `editable`; Alt with a digit is the key of the row over the letters), `matchesHotkey`, `isApplePlatform`, type `Hotkey` |
| Permissions | `PermissionProvider can={(permission) => …}`, `PermissionGate` (`permission` \| `anyOf` \| `allOf`, `fallback`: draws its children only to who may), `usePermission(permission \| permissions, 'all' \| 'any')`. It hides UI; it is not security, the API must enforce                                   |

### Known limits

- A toast raised while a modal is open is inert under it: say the error of a dialog inside it
  (`FormDialog` does).
- A controlled `InputRut` / `DatePicker` only moves between valid values and `''`: remount it
  with a new `key` to drop a half-typed text.
- `DataTable` with `onRowOpen` wraps the first cell in a button: that cell must be plain content.
- `FileUpload` checks the size of a file (`maxSize`) but uploads nothing: the app does, and says
  how far it is with `progress` / `getProgress`. It has no `value`: a file input is not
  controlled. `SignaturePad` has none either (its state is the strokes), its `required` is said
  to assistive technology and not enforced, and a reset of its form does not clear it. A
  `clearable` `Input` sits in a wrapper; `className` and `ref` still reach the input.
- `SearchSelect` and `MultiSelect` filter a list the app already has; options that come from
  an API as the person types are a `Combobox`. No chips, no «select all», no option creation.
- An `InputAmount` given `value={null}` is empty, whatever its `defaultValue`: `null` is an amount
  that was given (none), and only one without a `value` starts with its default.
- An amount has at most fifteen digits, its decimals included, and no more decimals than its
  currency. A full field takes no more: a key or a paste that would leave more is refused whole,
  none of its digits lost. A `value` or a text with more is no amount (`maskAmount` gives `''`,
  `parseAmount` gives `null`), never one cut to fit.
- The decimals of an amount are read from what was just typed or pasted only, as the locale
  writes them (`1,250.50` in the United States) or as the other half of the world does (a last
  separator of thousands with one or two digits after it: `1.250,50`). In a currency without
  decimals they are left out (`1250000.50` pasted in Chilean pesos is `1.250.000`, not a hundred
  times more). The sign of the currency sits before the amount in every locale.
- A control that sends its value through a hidden input (`InputAmount`, `InputRut`, `DatePicker`,
  `TimePicker`, `Combobox`, `SearchSelect`, `MultiSelect`) sends none while it is `disabled`; the
  ones built on an input send it to the form named by `form`, when that is given.
- A masked field (`InputAmount`, `DatePicker`, `TimePicker`) reads into what was just typed or
  pasted only: a key takes away no digit it did not touch. `DatePicker` takes a date pasted whole
  in the place of what it had, with a day or a month of one digit (`11/5/2026`) or as an ISO
  date; `TimePicker` gives its zero to an hour of one digit (`9:30`) when it was just typed or
  pasted, not when a digit of the hour was taken away.
- A masked field that is full (`InputAmount`, `DatePicker`, `TimePicker`, `InputRut`) takes no
  more: a key or a paste that does not fit is refused whole, its caret left where it was, as a
  `maxLength` does. To change a character, type over it or take it away. The masks themselves
  (`maskTypedDate`, `maskTypedTime`, `maskRut`) cut nothing: a text with more characters than a
  date, a time or a RUT has is none of them.
- A `DatePicker` or an `InputAmount` writes its value again when the language changes while the
  page is open; a text that was half typed is left as it is.
- `TimePicker` holds a wall-clock time: 24 hours in every language, no seconds, no time zone. A
  date and a time are a `DatePicker` and a `TimePicker` side by side. An hour picked alone stays
  within `min` and `max` (08 with a minimum of 08:30 is 08:30); in its columns, a minute picked
  before any hour gives 00 as the hour and keeps the panel open.
- `timeZone` and `currency` are set once, by `UiProvider`: a component drawn before they change
  keeps what it wrote until it is drawn again.
- Languages written from right to left are not supported.
- `Calendar` has a fixed width (its seven days): its month and year selects do not size to their
  chosen option, so it is the same size whatever month it shows.
- Long lists draw a window of their rows above 100 (the selects, `CommandPalette`, `Tree`,
  `TreeSelect`, and `EditableGrid` below): find-in-page reaches only the rows drawn; the keys, the
  scroll and the search reach them all. A long `Tree` assumes two heights of row (with and without
  a description): a `renderLabel` that draws taller rows makes its scroll bar approximate. Keep
  `nodes` and `renderLabel` the same between renders. A `Tree` is a flat list of rows, its
  hierarchy said by `aria-level`, `aria-posinset` and `aria-setsize`, with no nested groups.
  A `SearchSelect` / `MultiSelect` was measured with 2,000
  options (each label is folded once, an arrow key draws two options); keep `options` the same
  array between renders, since a new one is folded and drawn again. A `DataTable` draws only the rows that change (a new row, one selected) while `columns`,
  `onRowOpen` and `getRowLabel` are the same between renders, but a new order still lays every
  row out again: page it (`Pager`) rather than show hundreds of rows.
- The selection of a `DataTable` is of row ids: a row that leaves `rows` (another page, a filter)
  stays selected until «Clear selection» or until `selected` drops it, the count includes it,
  and `bulkActions` gets the rows in `rows` plus every id. There is no «select all results».
  The checkbox of a row is named by `getRowLabel`, else by the text of its first cell. A table
  with `status` or `selectable` has a `status` region of its own, besides the one of its `Pager`.
- A folded `FilterBar` moves its fields into the drawer, it does not draw them again: they keep
  what was typed. A `submit` / `reset` button that is a direct child is hidden there (the
  drawer has «Clear» and «Apply»); `foldBelow={0}` never folds.
- `EditableGrid` needs `UiProvider`: it asks to confirm before it removes rows with data, and
  says with a toast what its menu copied or could not paste. Its rows are its own (no `rows`
  prop): read and load them with the controller of `useEditableGrid()`, given as `grid`; a
  controller drives one grid. Keep `columns` the same array between renders (a new one draws
  every row again, and a different set of keys forgets what could be undone).
- `EditableGrid` draws up to 100 rows whole. Over that, only the rows in sight (and a few around
  them) are in the page: find-in-page does not reach the others, and `aria-rowcount` /
  `aria-rowindex` say where each row is. The row with the focus stays in the page wherever the
  scroll is. Its rows have one height: a long text of its lookup column is cut with an ellipsis
  (`title` has it whole). Measured in Chromium, a production build: loading 20,000 rows, a key
  in a cell and a block of 5,000 × 5 cells pasted leave no task over 50 ms, and a scroll through
  all 20,000 has no frame over 30 ms.
- The columns of an `EditableGrid` are exactly as wide as their `width` says (the table has a
  fixed layout, so they do not move while rows come and go); those without one, and the lookup
  column, share what is left. Keep at least one without a `width`. The table is never narrower
  than `--ui-grid-min-width` (56rem): in a narrow place (a dialog) set it lower, and
  `--ui-grid-max-height` (60vh) for how tall the grid gets before it scrolls.
- `EditableGrid` asks its `lookup` only for the rows in the page, each value once: a sheet of
  thousands of values pasted asks for the ones seen, and for the rest as they are scrolled to.
- `maxRows` of `EditableGrid` limits what the person adds (a paste, an insert, a duplicate, a
  fill, its button, Enter on the last row): a full grid ends without an empty row. `setRows()`
  takes every row it is given.
- `EditableGrid` is `role='grid'`, yet ← and → move inside the text of a cell, not between
  cells, and every cell is a Tab stop: it is a table of inputs. “Paste” of its menu reads the
  clipboard, which the browser asks permission for once (Ctrl+V never asks). The selection of
  several cells and the fill handle are for a mouse or a keyboard: a touch screen types and
  pastes in one cell at a time.
- A module of the kit has no side effect on import: what must run once goes in `UiProvider`.
- A context menu is a shortcut: a touch screen may not open it, so what it offers is also in a
  control in sight (a `DropdownMenu`). `EditableGrid` has its own.
- `Tooltip` shows on hover and focus only: never the only place of something a touch screen
  needs.
- The hint of a compact `Select`, `SearchSelect` or `MultiSelect`, and of one that cuts what is
  chosen, is a `Tooltip` around the control: `className` goes to that element, the one returned.
  A `Select` with a `title` of its own keeps only that one. `TreeSelect`, `CopyButton` and a
  `Button` with `iconOnly` still use the `title` of the browser: `IconButton` has the hint of the kit.
- Not verified with a real screen reader, nor in Safari or Firefox (developed against Chromium);
  forced colors were checked in Chromium's emulation only.
- Glass follows the system («reduce transparency»), the contrast chosen, and the person
  («Reduce transparency» in the settings, `data-material='reduced'`): where it costs frames,
  or for who wants none. Text over it is on a surface that keeps at least 62 % of its color, over a blur.
- Charts are bars, donuts and lines (`BarChart`, `DonutChart`, `LineChart`, `Sparkline`): no
  scatter, curves, stacked areas, axes in time (the categories of a line are evenly spaced) or
  zoom. Bars start at zero (a value under it is drawn as zero) and a donut skips what
  is zero or less. A chart draws at the width of its box (measured in px, so its text keeps its
  size), and a long category name of a vertical one is cut: `horizontal` reads them whole. In
  forced colors the marks keep their hues; the table of data and the tooltips carry the values.
- CSV only, no Excel: `parseCsv` reads the text and validates nothing; `ImportPreview` shows what
  the app's validation found.

## Conventions for components

- One folder per component in `components/<kebab>/`: `<Pascal>.tsx`, `.module.css` (inside
  `@layer ui.components`, tokens only) and `.spec.tsx`. Start from the `react-ui-component`
  scaffold (`.vscode/__templates__/`).
- English API. **No text in a component**: each one is in `i18n/en.ts` and `i18n/es.ts`, read
  with `useTexts()`. A text of the kit's own chrome («Close», «Remove», «(optional)») is
  overridden through `labels?: Partial<UiTexts['<component>']>`; a text that is the content or
  the name of one instance (a title, a `confirmLabel` / `submitLabel`, the `label` of a region)
  is a prop. The object is put over the texts of the language with
  `{ ...useTexts().calendar, ...defined(labels) }`: one given as `undefined` is one not given,
  and the text of the language stays (a plain `...labels` would put `undefined` in its place).
- A format called in a component takes the `locale` of `useLocale()`.
- `className` and `ref` pass through to the root element; native props spread onto it.
- Progressive enhancement: the build target includes browsers without the Popover API, `:has()`
  or `appearance: base-select`. Each use has a working fallback; never `light-dark()`, relative
  color syntax or anchor positioning.
- Inside the lib, import relatively (never through the barrel); never import `src/app`, the IoC
  container, the store or the router.
- A component renders and wires events; behaviour with state goes in a `<name>.hook.ts` next to
  it (`combobox.hook.ts`, `app-shell.hook.ts`), and what several share in `internal/` (never
  exported): `Modal`, `Popup` + `position.ts`, `HiddenInput`, `useControllableState`,
  `useFormReset`, `useMaskedCaret`, `insertedRange`, `undoChange`, `writeInput`, `defined`,
  `readPreference` / `writePreference`, `useOutsidePress`, `scrollParent` (what scrolls an
  element: the root of an IntersectionObserver), `twoDigits`, `counted` (a counted text of the
  language with its number), `useDebouncedCallback`,
  `useListWindow` + `listLayoutOf` (`list-window.model.ts`: the window of a long list) and
  `revealOption` (an option scrolled into sight only when it is out of it),
  `onDemand` + `useOnDemand` + `useOnDemandWindow` (`on-demand.ts`: a part no first screen shows, fetched when it is
  needed or once the page is painted and the browser idle — the dialogs of `useDialogs()`, the
  windows of `SettingsDialog`, `TutorialsDialog` and `ShortcutsDialog`, the tour; a new part also names its modules in `UI_ON_DEMAND`
  (`vite/on-demand.modules.ts`; the build fails when one is missing), and nothing loaded with the
  entry may import them).
- The build rules of the kit are its own Vite plugin, `uiCore()` in `vite/ui-core.plugin.ts`,
  which `vite.config.ts` calls (never exported by the barrel: it runs in Node, at build time). It
  splits the kit by rule, not by size: what the entry needs is one chunk (`vite/kit-shell.ts`),
  what two pages or more use another, what one page alone uses stays in that page's chunk. A
  module of the kit must not rely on being imported for a side effect: only the barrel and the
  stylesheets are kept for one. `kitLayers` writes the order of the cascade layers at the top of
  every stylesheet of the kit: the first one a browser reads decides it.
- A rule that changes what the stylesheet of another module sets (`control.control`) goes through a
  parent (`.root > .select`, the selects of `Calendar`): both are in `ui.components`, and with one
  class each the stylesheet read last would win, which the chunks decide, not the imports.
- CSS authoring: nest `@media` / `@container` / `@supports` inside the rule they change, and
  variants through a custom property of the component rather than a more specific selector.

## Testing

Specs assert roles, names, ARIA and `data-*` state — never class names (Vitest does not process
CSS). Helpers for what happy-dom lacks live in `__mocks__/`: `mockMatchMedia()` (system theme
and contrast), `mockPopover()` (the top-layer path of a popup; without it the fixed-box fallback
runs), `mockRect()` (geometry: placement is tested in `internal/position.spec.ts`) and
`mockIntersectionObserver()` (what is in sight, as the test says). Each one
restores itself when the test ends, whatever its outcome: call its `restore()` only to take it
away before that. A list of more than 100 options draws only its first ones in a spec (happy-dom
has no layout): reach a far one by the keys or the search, as a person would.

What a browser loads on demand (the dialogs of `useDialogs()`, the windows of the settings, the
tutorials and the shortcuts, the tour) is there from the start in a spec: `__mocks__/preload.setup.ts`, a setup file of `vitest.config.ts`,
loads it before each spec file, so a dialog opens at once (`getByRole`). The path where it is not
there yet — a question asked before its dialog arrived, a load that fails — is tested with fresh
modules: `vi.resetModules()`, a `vi.doMock` of the part, and a dynamic import of what is under
test (`Dialogs.loading.spec.tsx`, `SettingsDialog.loading.spec.tsx`).

A spec runs as the kit is by itself: English, US dollars. One that reads Spanish texts or Chilean
formats says so once, at its top, with `inChile()` (`__mocks__/locale.mock.ts`); one that needs
another place gives the locale to the format it calls, or calls `configureLocale` and undoes it
in its cleanup.

In an app spec, render what the kit needs around the component: `<UiProvider>` for anything that
asks (`useConfirm()`, `useDialogs()`), shows toasts or links through the router
(`link={RouterLink}`), and call `dismissToast()` after each test — the toasts live beyond the
tree.
