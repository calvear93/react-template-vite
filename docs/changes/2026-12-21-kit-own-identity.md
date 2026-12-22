---
status: done # planned | in-progress | done | dropped
---

# An identity of its own for the kit, on a Mac base

## Goal

Most of the sheets of the kit were still those of the scaffold it came from. Eleven aspects,
chosen by the owner over a gallery of samples, give it a look of its own: a signature color,
thumbs that slide, a spring, continuous corners, tiles for the icons, and lighter controls,
tables and questions.

## Plan

- [x] Tokens: signature, spring, corner shape, sizes of the controls, headings, focus of a field
- [x] `SegmentedControl`, `Tabs variant='box'`, `Switch`, `Checkbox`, `RadioGroup`, `Button`, fields
- [x] `Table`, `DataTable`, the three questions, `Modal`, `Popup`
- [x] `IconTile`, `tile` in `AppShell` and `SettingsDialog`
- [x] The catalog, the README and the skill

## Decisions

- The signature is the violet of the logo, and the blue when the person chose the purple accent ·
  it is the second tone of a loader, which needs two · the gold it had
- Menus stay as they were · the owner left that aspect out
- The thumb is anchored to the chosen segment (CSS anchor positioning) · segments are not of one
  width, and no script measures them · without `anchor-scope` the segment draws the thumb, still
- Controls are 26/30/36/42 px with a fine pointer and keep 32/36/42/48 under a finger · a button
  and a field of a size are as tall as each other, the segmented control too
- `corner-shape` is said by each rule with the radius of a control or a surface · a rule for
  everything would deform circles and pills
- `--ui-color-table-head` stays, transparent · an app that wants the band of
  [the earlier change](2026-11-22-table-head-band.md) gives it a color
- A solid button darkens towards its foot instead of lightening at its top · its white text keeps
  4.5:1 with every accent
- `tile` is asked for, item by item · a menu with none stays as it was
- A drawer has no spring · past its end it would part from the edge it hangs from
- Two leftovers fixed on the way: the pictures of the themes in the settings were tinted green,
  and the track of a `Slider` used a token nobody defined, so it was not drawn

## Verification

- Gate: `pnpm lint` and `pnpm stylelint` clean, `tsc --noEmit` clean, `pnpm build:dev` built,
  `pnpm test:dev --coverage --run` → 260 files, 3,778 tests passed (3,780 with the two
  specs of `tile` added after it, run without coverage); coverage 98.43 % statements,
  95.74 % branches, 97.97 % functions, 99.13 % lines.
- Edge on the dev server, the thirteen sections of the catalog, the home and the detail in eleven
  modes (light, dark, pure black, high contrast on both, compact, purple accent, less motion,
  Spanish, a phone of 390 px with touch, forced colors): no console error or warning, nothing
  wider than its page.
- Measured: the thumb ends on the chosen segment, with several on a page; fields and buttons are
  36 px (42 with touch, 32 compact); the arrows move a segmented control and Space a checkbox and
  a switch; the thumb and the knob seen right on a page written right to left.
- Contrast worked out for the six accents in light, dark and pure black: text on a solid fill 4.72
  or more, the edge of what is on 4.72, the knob of a switch that is off 3.3, text on a chosen row
  13.5.
- Looked at: the seven questions, the settings, tables with a selection, the home.

## Not included / assumptions

- The menus. The scaffold it came from.
- Not checked: Safari and Firefox (round corners and a still thumb where they lack the feature),
  a real phone, a real screen reader, paper.
