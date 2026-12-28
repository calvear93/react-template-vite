# AGENTS.md

Skills are catalogued in [`.ai/README.md`](.ai/README.md). Before a change that is not trivial,
or when unsure whether to ask or decide, read
[`ways-of-working`](.ai/skills/ways-of-working.md).

React SPA template on Vite: IoC, feature flags, a typed router, a UI kit (`#libs/ui-core`),
Atomic Design, and a PWA.

Precedence: user instructions, then this file, then existing code patterns.

## Stack

- **Core:** React with the React Compiler on, TypeScript (strict), Vite.
- **App libs:** react-router through `#libs/router`, Zod, jotai.
- **Styling:** the UI kit `#libs/ui-core` (React + CSS, `--ui-*` tokens, no runtime dependency),
  CSS Modules on its tokens.
- **Build:** vite-plugin-pwa, `@calvear/env`.
- **Tests:** Vitest + Testing Library (happy-dom).

## Commands

```bash
pnpm start:dev                  # dev server with HMR (http://localhost:3003)
pnpm test:dev --run [path]      # tests once (drop --run for watch)
pnpm lint --fix                 # ESLint + Prettier (style is enforced here)
pnpm stylelint                  # CSS lint
pnpm env:schema                 # after adding or renaming an env var
pnpm build:dev                  # production build (dist/)
```

**Gate:**
`pnpm lint && pnpm stylelint && pnpm exec tsc --noEmit && pnpm build:dev && pnpm test:dev --coverage --run`

The other scripts are in `package.json`: run only commands that exist there.

## Layout

```
src/app/app.{ioc,features,routes}.ts(x)   DI bindings · feature flags · route table (the landing page imported, the rest lazy)
src/app/app.help.ts             search, tutorials, shortcuts and the text of «About», off until declared
src/app/app.identity.ts         the icon, color and area of the app, over its menu and in «About»
src/app/llms.md                 the site's llms.txt for AI agents (%APP_NAME%, %BASE_URL%; agentFiles() in vite.config.ts)
src/app/components/{atoms,molecules,organisms}/   shared UI (Atomic Design)
src/app/layouts/<name>/         <Name>.layout.tsx (templates)
src/app/pages/<name>/           <Name>.page.tsx (+ .module.css, .spec.tsx, components/, store/)
src/app/store/                  app-wide jotai stores (*.store.ts)
src/libs/{ioc,feature,router,ui-core}   #libs/* (each has a README: the API reference);
                                ui-core is the UI kit, its live catalog is the /ui route
.vscode/__templates__/          scaffolds: start every new file from one
```

The reference implementation is `src/app/pages/detail/` (page, lazy route, IoC, feature flags,
store and specs).

## Rules (the ones lint can't check)

- **No manual memoization.** The React Compiler handles it, so don't add `useMemo`,
  `useCallback` or `memo` unless profiling proves a need. Effects are only for syncing with
  external systems.
- **Config:** never hardcode URLs or keys: they live in `env/`
  ([`env/README.md`](env/README.md)). Use `import.meta.env.APP_*` directly, since Vite inlines it
  at build time. Only `APP_*` vars reach the browser, and everything there is public: no secrets
  in a SPA.
- **Services:** data access is a service bound in `app.ioc.ts` and resolved with `useInjection`,
  never a raw `fetch` in a component. Validate external data with Zod.
- **Build the UI from the kit:** every element, token and formatted value comes from
  `#libs/ui-core`; which one, and the kit's rules, in [`ui-core`](.ai/skills/ui-core.md).
- **UI states:** every async UI handles loading, empty and error.
- **Filters stay, the content reloads:** a page with filters keeps them mounted and reloads only
  the results; how, in [`app-libs`](.ai/skills/app-libs.md) → A page with filters.
- **Structure and state:** follow [`structure-state`](.ai/skills/structure-state.md) for
  Atomic Design levels, page and layout files, and jotai stores.
- **App libs:** IoC, feature flags and routing work as described in
  [`app-libs`](.ai/skills/app-libs.md).
- **Tests:** ship them with the code; how to write them, the coverage target and the one surprise
  of this setup are in [`testing`](.ai/skills/testing.md).
- **Types:** prefer `unknown` or generics. `any` is fine when an exact type adds complexity
  without safety.
- **Style is tooling-owned.** ESLint, Prettier and Stylelint enforce formatting; the order of
  imports, props, members and CSS properties; CSS nesting; file and class naming; the hooks
  rules; `test()` over `it()` and the Testing Library rules; no `process` in the browser; libs
  imported through `#libs/*`. Run `pnpm lint --fix`; nothing else in this layer restates them.

## Done

- The gate (Commands) is green and the change was run, not just read: `pnpm start:dev`, open
  the page and use the feature, with no console errors.
- A failure is fixed at its cause: never weaken a test, add a sleep, `eslint-disable` a rule,
  `@ts-expect-error` an error, or reach for `any` to hide a real type error.
- A non-trivial change closes its record ([`docs/changes/`](docs/changes/README.md)):
  `status: done`, Decisions and Verification from real output.

## Language

Code, comments, docs and commits are in English. Exception: business-domain terms the user
defines as entities (e.g. `Siniestro`) keep their original name. Talk to the user in their
language.

## Commits

Use Conventional Commits + Gitmoji: `<type>(<scope>) <gitmoji>: <description>`.
For example: `feat(cart) ✨: add coupon field`, `fix(router) 🐛: …`, `refactor ♻️`, `test ✅`,
`docs 📚`, `chore(deps) 🔧`. For non-trivial changes, add `Refs: docs/changes/<file>.md` to the
commit body.
