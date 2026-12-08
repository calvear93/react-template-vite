---
status: done # planned | in-progress | done | dropped
---

# Clinical screens and the session: patient banner, signature, periods, schedule, idle warning

## Goal

The work template's kit gained, on 7 December, the pieces of clinical screens: `PatientBanner`,
`SignaturePad`, `PeriodTimeline`, `ResourceSchedule`, and `IdleWarning` + `useIdle()` before a
session ends by inactivity. Ported by hand: bilingual texts, locale-aware dates, no country of its
own.

## Plan

- [x] `components/{patient-banner,signature-pad,period-timeline,resource-schedule,idle-warning}/`
      with their specs (Spanish texts and the time of Santiago kept with `inChile()`)
- [x] Their texts in `i18n/en.ts` and `i18n/es.ts`; the axis, the heads of the days and the dates
      written with the locale of the page (`byLocale`, `useLocale()`)
- [x] Catalog section «Clinical and session» (`/ui/clinical`) in English, with its spec
- [x] Barrel, lib README rows, `ui-core` skill rows; gate; browser

## Decisions

- `PatientBanner` takes a `documentNumber` and a `formatDocument` (default: as it is) instead of a
  RUT, and says «ID» / «Coverage» (es: «Documento» / «Previsión») · any country's document; a
  Chilean app passes `formatDocument={formatRut}` and `labels={{ document: 'RUT' }}` (its spec
  does) · a `rut` prop
- A week of `ResourceSchedule` starts on Monday in every locale · «5 days» is the working week; the
  first day of the week of the locale (Sunday in `en-US`) would show Sunday to Thursday
- «Today» and «now» are those of the app's time zone (`todayIso`, `nowTime`) · the work kit's
  Chile, fixed

## Verification

- Gate: `pnpm lint` 0 errors (1 older warning, `Tabs.tsx` 153), `pnpm stylelint` clean,
  `pnpm format`, `tsc --noEmit` clean, `pnpm build:dev` built, `pnpm test:dev --coverage --run` →
  235 files, 3,253 tests passed (98.61 % statements, 96 % branches).
- Browser: Edge on `/ui/clinical` (port 3011), light and dark, 1280 and 390 px: the banner shows
  «ID», «38 years», «Coverage» and folds the second one to a line; no console error or warning, no
  horizontal overflow.

## Not included / assumptions

- No other document formatter than `formatRut` ships with the kit.
