<h2 align="center"><b>Vite React Skeleton</b></h2>
<h3 align="center"><b>SPA</b></h3>

<br />

<p align="center">
  <a href="https://reactjs.org/" target="blank"><img src="https://upload.wikimedia.org/wikipedia/commons/a/a7/React-icon.svg" width="220" alt="React Logo" /></a>
</p>

<p align="center">
  Vite skeleton for React with TypeScript.
</p>

<p align="center">
  <a href="https://github.com/calvear93/react-template" target="_blank">
	<img src="https://img.shields.io/github/license/calvear93/react-template" alt="Package License" />
  </a>
</p>

## 📥 **Getting Started**

> ⚡ **Quick start:** run `pwsh ./INIT.ps1` to configure the project interactively — it fills the placeholders below, drops the template's change records, formats the result, and removes itself.

Otherwise, replace these terms across the project by hand:

- `(((project-name)))` — project name, e.g. `my-project`
- `(((app-name)))` — app name, e.g. `home-web`
- `(((app-title)))` — app title, e.g. `Sample App`
- `(((app-description)))` — short description of the app
- `(((base-path)))` — public base path, e.g. `web` (empty = root `/`)

1. Install [Node.js](https://nodejs.org/) — see `engines.node` in `package.json`.
2. Install [pnpm](https://pnpm.io/installation) — see `engines.pnpm` in `package.json`.
3. Run `pnpm install`.
4. Run `pnpm env:schema` to keep the env JSON schema in sync.
5. Start with `pnpm start:dev` (or run tests with `pnpm test:dev`).

### 🐳 Docker

- Build: `docker build --no-cache --build-arg ENV=dev -f Dockerfile --tag image_name .`
- Run: `docker run -d -it -p 8080:8080/tcp --name container_name image_name`
- Open `http://localhost:8080/` in your browser.

## 📋 **Environments**

This template uses an environment loader (`env` CLI) and ships with two environment names:

- **dev**: local development
- **release**: production-like settings

You can add more environments (e.g. `qa`, `prod`) by creating the corresponding files under `env/` and updating `env/appsettings.json` if needed.

## 🧪 **Executing**

Scripts are environment-scoped via `:<env>` (`dev` or `release`), e.g. `pnpm start:dev`. The
day-to-day commands and the quality gate live in [AGENTS.md → Commands](AGENTS.md#commands);
`package.json` has the full list.

Three of them run outside the daily loop: `pnpm perf:lighthouse` audits the production build on
mobile and desktop (never the dev server); `pnpm perf:interaction` measures on that build what a
click costs in the kit (a dialog, a menu, a select, a tooltip, a tab, folding the side bar: how
long until it shows and until it is still, and its longest frame), and with `-- --budget` fails
over the budget written in `scripts/interaction.mjs`; and `pnpm gen:icons` regenerates the PWA
icons from the source SVG (`public/icons/logo.svg`).

## 🏗️ **Architecture Overview**

This React SPA is built around a few in-house libraries; each ships its own README with usage and examples:

- **📦 Dependency Injection (IoC)** — React-context IoC container · [`src/libs/ioc`](src/libs/ioc/README.md)
- **🛣️ Routing** — central route config with lazy loading and nested layouts · [`src/libs/router`](src/libs/router/README.md)
- **🎛️ Feature Flags** — runtime feature toggles for controlled rollouts · [`src/libs/feature`](src/libs/feature/README.md)
- **⚛️ State** — Jotai-backed store (`src/app/store/`) for fine-grained reactive state
- **🧩 Components** — Atomic Design (atoms/molecules/organisms), co-located hooks and CSS Modules

## 🎓 **Help for the people who use the app**

The settings always end with «About»: what application this is, its version, its environment, when
it was published and a button that copies it for support. The rest is optional and declared in
`src/app/app.help.ts`; once declared, «Help» shows beside the settings:

```ts
export const help: AppHelp = {
	description: 'The purchase orders of your area.',
	// Alt + 1 to 9 open the pages of the menu; «?» shows the list
	shortcuts: { items: [{ keys: ['mod', 'K'], label: 'Search' }], menu: true },
	tutorials: () => import('./tutorials.json'),
};
```

- **Guided tutorials:** create `src/app/tutorials.json` (the editor completes its fields) and name the
  parts of your pages with `data-tour='name'`. How to write each step:
  [`#libs/ui-core` → Tutorials](src/libs/ui-core/README.md#tutorials).
- **A broken tutorial never reaches a person:** `src/__tests__/tutorials.test.ts` checks that each part,
  page and icon it names is in the code.

## 📚 **Documentation**

Conventions, patterns, and worked examples live in the docs — start with whichever fits:

| Topic                                                               | Where                                              |
| ------------------------------------------------------------------- | -------------------------------------------------- |
| Project contract (stack, rules, conventions)                        | [`AGENTS.md`](AGENTS.md)                           |
| AI skills (ways of working, structure/state, libs, UI kit, testing) | [`.ai/`](.ai/README.md)                            |
| Change records (plans + decisions)                                  | [`docs/changes/`](docs/changes/README.md)          |
| Canonical code scaffolds for new files                              | [`.vscode/__templates__/`](.vscode/__templates__/) |
| Environment configuration                                           | [`env/README.md`](env/README.md)                   |
| Library usage (IoC · Router · Feature flags)                        | [`src/libs/`](src/libs/)                           |

## 🧰 Configuring fnm (Fast Node Manager)

fnm (Fast Node Manager) is a lightweight Node.js version manager used by this template to run multiple Node versions easily.

- Install fnm following the official instructions: https://github.com/Schniz/fnm
- On Windows, fnm stores the default Node alias file at:
  `C:\Users\{username}\AppData\Roaming\fnm\aliases\default`

Important: Add `C:\Users\{username}\AppData\Roaming\fnm\aliases\default` to your Windows System PATH so Node MCP servers can find the fnm-managed Node; then restart your terminals.
