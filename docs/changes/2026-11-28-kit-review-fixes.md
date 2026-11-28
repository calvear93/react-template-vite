---
status: done # planned | in-progress | done | dropped
---

# Five fixes the work kit got from a review

## Goal

A review of a project that uses the work kit found defects this kit shares, since it ported the
same components. The ones that apply here:

- `matchesHotkey` threw on a keydown that carries no `key` (the autofill of a browser sends one),
  and no hotkey could name the key `+`;
- `useCopyButton` called `onCopied` inside the `try` of the clipboard: when the callback threw, the
  button said it could not copy and `onError` heard an error that was not the clipboard's;
- the fill of a `Slider` grew to the right whatever the direction of the text;
- `FileUpload` and `FileUploadMultiple` drew the same box twice;
- the server of `pnpm perf:lighthouse` died on a path with an escape that is not one.

## Plan

- [x] Specs first: a key event without a key matches nothing; `ctrl++` and `+` match the key +; a
      copy whose `onCopied` throws still says it copied and tells `onError` nothing
- [x] `internal/use-hotkeys.hook.ts`, `components/copy-button/copy-button.hook.ts`,
      `components/slider/Slider.module.css` (`--ui-slider-toward`, `to left` under `:dir(rtl)`)
- [x] `components/file-upload/FileUploadBox.tsx`: the box both uploads are drawn in; same props,
      same markup, their specs untouched
- [x] `scripts/lighthouse.mjs`: a path that cannot be decoded is answered with a 400

## Decisions

- Ported as they are in the work kit · the code is the same; only the texts of the uploads differ
  (they come from `i18n`)
- Not ported, because they do not apply: the size of a splitter given as no number (its hook takes
  a typed number and checks the stored one), a tree that never stops its loads (it aborts them when
  it leaves the page), the palette of the catalog (React takes its hotkey away) and the entities
  of `llms.txt` (it is written from a template)

## Verification

- Before the fixes the four new specs failed (a key event without a key threw; `ctrl++` and `+`
  matched nothing; a copy whose `onCopied` threw said it failed); they pass after them, and the
  specs of both uploads pass untouched.
- Gate: `pnpm lint` 0 errors (3 warnings, in `Dialog.spec.tsx` and `Tabs.tsx`, there before),
  `pnpm stylelint` clean, `tsc --noEmit` clean, `pnpm build:dev` built,
  `pnpm test:dev --coverage --run` → 197 files, 2,780 tests passed.
- Edge on the dev server, no console errors: on `/ui/fields` a slider fills from the left up to its
  thumb, and from the right inside a block with `dir='rtl'`; on `/ui/pickers` the four uploads are
  groups named by their label, a file chosen turns the single one to «Change the file», one of
  another type says why, and two files join the list of the multiple one.

## Not included / assumptions

- A path with a wrong escape was not sent to the server of the measure: the guard is five lines
  around `decodeURIComponent`, and the script has no spec.
- Languages written from right to left are still not supported as a whole: the slider only stays
  consistent with its native control.
