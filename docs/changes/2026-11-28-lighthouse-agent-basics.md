---
status: done # planned | in-progress | done | dropped
---

# Lighthouse of the build, and the basics an AI agent reads

## Goal

Lighthouse on the dev server scored 54 (FCP 16.5 s, 361 unbundled modules and a development React):
it measures nothing production ships. `pnpm perf:lighthouse` measures the build. Its agentic checks
failed because `/llms.txt` and `/ai-catalog.json` were answered with the app's index.html.

## Plan

- [x] `lighthouse` (devDependency) and `scripts/lighthouse.mjs`: builds, serves `dist/` as nginx does,
      runs Lighthouse on the installed Chrome or Edge (mobile and desktop), prints the medians;
      reports in `.lighthouse/` (gitignored, ignored by ESLint and Prettier)
- [x] `src/app/llms.md` → the site's `llms.txt` through `agentFiles()` (`vite.config.ts`), which also
      gives a 404 on the dev and preview servers for a missing `.txt`, `.json`, `.xml`, `.md` or
      `/.well-known/*`
- [x] `nginx.conf`: those paths 404 (`/.well-known/` too, ahead of the dotfile 403)
- [x] `AGENTS.md`: the command and `llms.md`

## Decisions

- The landing page was already imported (not lazy): nothing to change in the routes
- No `ai-catalog.json` / `ard.json` (no agentic resources) and no WebMCP (origin trial)

## Verification

- Dev server (reproduced): performance 54, FCP and LCP 16.5 s, 361 requests.
- Build (`pnpm perf:lighthouse`, medians of 3): mobile 100 (FCP and LCP 1,540 ms, CLS 0), desktop
  100 (377 ms); agentic: `llms-txt` passes, the accessibility tree and CLS pass.
- nginx 1.29 in Docker: `/`, `/detail` 200 HTML; `/llms.txt` 200 text; `/ai-catalog.json`,
  `/.well-known/ard.json`, `/missing.json`, `/assets/nope.js` 404; `/.env` still 403.
- Gate: `pnpm lint` 0 errors (3 older warnings), `pnpm stylelint` and `tsc --noEmit` clean,
  `pnpm build:dev` built, `pnpm test:dev --coverage --run` → 197 files, 2,775 tests passed.

## Not included / assumptions

- None.
