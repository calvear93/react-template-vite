---
status: done # planned | in-progress | done | dropped
---

# One home per rule in the AI layer

## Goal

Several rules of the AI layer were written in two or three files, a few restated what ESLint and
Stylelint already enforce, and two facts no longer matched the code. Each rule now lives in one file
and the rest link to it, so `AGENTS.md` (always loaded) is shorter and nothing drifts. Same pass as
the work template's `ai-layer-coherence` record (ACHS.Scaffold.Web.React, 2026-11-21).

## Plan

- [x] One home each: the kit's rules (elements, tokens, formats) → `ui-core` → Rules, with one
      clause and a link left in `AGENTS.md`; the page's default export → `structure-state` (page
      files), out of `AGENTS.md` and `app-libs`; the IoC and router setup of a test, the coverage
      target and the cleanup surprise → `testing`, out of `AGENTS.md` and `app-libs`; "never get
      past a failure" → `ways-of-working` §3, linked from `AGENTS.md` → Types and §4; the reference
      implementation → `AGENTS.md` → Layout
- [x] Lint-owned rules removed: `process` in the browser, `any` as a warning, `test()` over `it()`
      and the Testing Library rules, Stylelint's property order and nesting; the one list of what
      lint owns is `AGENTS.md` → Rules → Style is tooling-owned, named by `.ai/README.md`
- [x] Facts: the coverage target is not a threshold (`vitest.config.ts` has none, the gate's
      `--coverage` only reports it); `createRouter` takes `routes` (a test with
      `createRouter({ type: 'memory' })` does not type-check); README's skills row names all five
- [x] Shared bodies: `ways-of-working` §3 says what gaming the gate is (a sleep added to the
      list); `docs/changes/README.md`: a project starts its own history, and the gate line asks for
      the result of each step
- [x] `.github/instructions`: already one pointer form, unchanged

## Decisions

- The kit rule keeps a clause in `AGENTS.md` beside the `ui-core` link · it is the rule every screen
  depends on, and `AGENTS.md` is always loaded · a bare link, which an assistant may not follow
- Coverage stays a target, said as one · adding thresholds to `vitest.config.ts` changes the gate,
  outside a docs pass · keeping "≥ 80% coverage" next to a gate that never fails on it

## Verification

- Every relative link of `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `README.md`, `.ai/**`,
  `.github/**` and `docs/changes/README.md` resolves: 46 checked, none broken.
- `prettier --check` on the touched files: clean.
- Facts checked against the code: `react({ compiler: true })` and `PORT` 3003
  (`vite.config.ts`, `env/appsettings.json`); `vitest/consistent-test-it`, `no-restricted-globals`
  for `process`, `no-restricted-imports` for `../libs/` (`eslint.config.js`); `order/order` and
  `csstools/use-nesting` (`.stylelintrc`); `MemoryRouterConfig.routes` required
  (`src/libs/router/hoc/create-router.hoc.tsx`); `atomFamily` absent from `jotai/utils`.

## Not included / assumptions

- No rule was dropped: each one was moved, deduplicated or corrected.
