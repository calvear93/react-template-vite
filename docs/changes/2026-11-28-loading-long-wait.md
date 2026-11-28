---
status: done # planned | in-progress | done | dropped
---

# Loading: the loader of an area or a page, that tells a long wait

## Goal

A page that waited for a slow network showed a small ring and «Loading» for as long as it took: 20
seconds of that read as a page that hung. The kit had one way to say «loading», the `Spinner`, the
same for a button and for a whole page.

`Loading` is the loader of an area or a page: a mark with an arc going around it, and what is
loading in words. When the wait grows longer than usual the text changes, three times, to say it is
still loading.

## Plan

- [x] Specs first: `loading.model.spec.ts` (the messages at their times, what it says after how
      long, when it changes next) and `Loading.spec.tsx` (the three changes on a clock of the test,
      own messages, messages off, the mark of the app, no timer left behind)
- [x] `components/loading/`: `loading.model.ts`, `Loading.tsx`, `Loading.module.css`, in the barrel
      with `LOADING_WAITS`, `loadingMessages` and `LoadingMessage`
- [x] Its texts in `i18n/en.ts` and `i18n/es.ts`: the label and the three messages
- [x] The app waits with it: the router (the whole page), the catalog page and `FetchBox`
- [x] The catalog: one loader, and a long wait four times sooner with a button to repeat it

## Decisions

- A new component, `Spinner` untouched · a ring of 16 px is right inside a button or over a table
  that reloads · one component with a mode for each, which would have two looks under one name
- A plain tile in the primary color stands in the orbit; `mark` puts the logo of the app there ·
  the kit has no logo of its own · a required mark, which would leave every loader to be given one
- The track has the shape of the mark (a square of rounded corners), not a circle · it reads as of
  the mark, not as any spinner
- The messages by default, in every `Loading`, in the language of the page · a long wait is not of
  one screen · on only where asked, which leaves the mute screen where nobody thought of it.
  `messages` takes others, or `false`
- 4, 10 and 20 s (`LOADING_WAITS`), apart from the texts · the times are the same in every
  language; under 4 s a wait is a usual one, and 20 s is where a slow network was measured to give
  up on a connection
- No message promises an end · the kit does not know how long is left
- The text that leaves goes first, the new one comes after · across each other, the two were read
  one over the other halfway
- The wait is counted from when the loader first shows · a parent that draws again never starts it
  again
- Two lines are kept for the text · a message that wraps moves nothing around

## Verification

- Specs: 30 new (15 of the model, 13 of the component, 2 of the catalog), all passing; they were
  written with the component, and first run with it in place.
- Gate: `pnpm lint` 0 errors (3 warnings, none in these files), `pnpm stylelint` clean,
  `tsc --noEmit` clean, `pnpm build:dev` built, `pnpm test:dev --coverage --run` → 199 files, 2,843
  tests passed (2,813 before).
- Edge on the catalog (`vite` dev server, the page of actions), no console errors: the mark of
  36 px in an orbit of 54 px, and of 64 px in 96 px; the arc `rgb(65, 105, 225)` on a track
  `rgb(232, 232, 237)`; the long wait says the label and then each message at its time, the block
  259 px tall at every moment; with `data-motion='reduce'` the arc takes 4.2 s a turn and the texts
  change at once. Seen in light and in dark.

## Not included / assumptions

- `Spinner` and `LoadingOverlay` are as they were.
- The app of the template keeps the plain tile: its logo is not given as the mark.
