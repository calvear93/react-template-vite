---
status: done # planned | in-progress | done | dropped
---

# The glass can be turned off by the person

## Goal

Glass was turned off by the system alone («reduce transparency», forced colors, more contrast).
In an app built on the kit the blur cost frames where the page is drawn without a graphics card,
and it had to be turned off by hand there. The person can now turn it off in the settings.

## Plan

- [x] Specs: the store, the script of the first paint, the switch of the settings
- [x] `data-material='reduced'` in the tokens of the material
- [x] The theme store, `useTheme` and `public/ui-theme-init.js`
- [x] «Reduce transparency» in Settings › Accessibility
- [x] The README of the kit

## Decisions

- A switch that is on or absent (`ui.material`, `data-material='reduced'`) · three states with
  «as the system»: the system's wish is already kept by the tokens, and cannot be undone here
- In Accessibility › Reading, the name the systems give it · in Appearance
- The tokens of the material alone change · a rule in each component, which none has today

## Verification

- Gate: as in `2026-12-23-interaction-check.md` (same run): 3,752 tests passed.
- Edge, the built app, a dialog open on `/ui/ask`, light and dark: with glass the panel and the
  bar have `blur(28px) saturate(1.8)` and the veil `blur(3px)`; with `ui.material = reduced`
  kept and the page loaded again, `data-material` is on `<html>` before the app starts and no
  element of the dialog, nor the bar, has a `backdrop-filter`. Seen in the pictures: the page
  behind the dialog is sharp and dimmed, the panel opaque.
- The switch itself is covered by `SettingsDialog.spec.tsx`; it was not pressed in the browser.

## Not included / assumptions

- `--ui-material-edge` stays: the hairline of light is not transparency.
- Not checked: Safari, Firefox.
