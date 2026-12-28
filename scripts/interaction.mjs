/**
 * Measures what a click costs in the production build: how long until what it opens is in
 * sight, until it stops moving, and the longest a frame took on the way. Lighthouse measures
 * the load; this measures the pieces of the kit being used, on the pages of its catalog
 * (`/ui`). `dist/` is served the way nginx serves it and the Chrome or Edge installed is
 * driven with real clicks and keys (no browser is downloaded).
 *
 * The figures depend on the machine and on its screen: compare them with others taken on the
 * same one. The browser is headless, which draws at 60 frames a second.
 *
 * Usage (after a build; `pnpm perf:interaction` builds first):
 *   node scripts/interaction.mjs [--runs 5] [--only fold] [--budget]
 * `--budget` ends with 1 when a case goes over its budget (`BUDGET`, or its own).
 * `CHROME_PATH` picks the browser; `BASE_URL` (set by the env loader) is the base of the app.
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, relative, resolve as resolvePath } from 'node:path';
import { parseArgs } from 'node:util';
import { openPage } from './cdp.lib.mjs';
import { BASE, DIST, launch, median, serve } from './serve-dist.lib.mjs';

const ROOT = resolvePath(import.meta.dirname, '..');
const OUT = join(ROOT, '.lighthouse');
const { values: args } = parseArgs({
	options: {
		budget: { default: false, type: 'boolean' },
		only: { multiple: true, type: 'string' },
		runs: { default: '5', type: 'string' },
	},
});

/** The most a case may take (ms): until it shows, until it is still, and its longest frame. */
const BUDGET = { frame: 50, settled: 600, shown: 150 };

const one = (selector) => `document.querySelector(${JSON.stringify(selector)})`;
const button = (text) =>
	`[...document.querySelectorAll('main button')].find((button) => button.textContent.trim().startsWith(${JSON.stringify(text)}))`;
const fold = one('aside button[aria-expanded]');

/**
 * What is measured. `act` is what the person does, `shows` an expression that gives what it
 * brings into sight, `undo` what puts the page back; `starts` is the event the clock starts at.
 */
const CASES = [
	{
		name: 'dialog',
		path: 'ui/ask',
		shows: one('dialog[open]'),
		act: (page) => page.click(button('View the details of the repo')),
		undo: (page) => page.press('Escape'),
	},
	{
		name: 'menu',
		path: 'ui/act',
		shows: one('[role="menu"]'),
		act: (page) => page.click(one('main [aria-haspopup="menu"]')),
		undo: (page) => page.press('Escape'),
	},
	{
		name: 'select',
		path: 'ui/choose',
		shows: one('[role="listbox"]'),
		act: (page) => page.click(one('main [aria-haspopup="listbox"]')),
		undo: (page) => page.press('Escape'),
	},
	{
		// the hint waits before it shows: that wait is the kit's, not a cost
		budget: { shown: 900 },
		name: 'tooltip',
		path: 'ui/ask',
		shows: one('[data-opened-by]'),
		starts: 'pointerover',
		act: (page) => page.hover(button('Bottom')),
		undo: (page) => page.leave(),
	},
	{
		name: 'tab',
		path: 'ui/navigate',
		shows: "(() => { const tab = document.querySelectorAll('main [role=\"tab\"]')[1]; return tab?.ariaSelected === 'true' ? tab : null; })()",
		undo: (page) => page.click(one('main [role="tab"]')),
		act: (page) =>
			page.click('document.querySelectorAll(\'main [role="tab"]\')[1]'),
	},
	{
		// the page is laid out once, with all it holds
		budget: { frame: 80 },
		name: 'fold',
		path: 'ui/navigate',
		shows: one('[data-folded="true"]'),
		act: (page) => page.click(fold),
		undo: (page) => page.click(fold),
	},
	{
		budget: { frame: 80 },
		name: 'unfold',
		path: 'ui/navigate',
		shows: one('[data-folded="false"]'),
		act: (page) => page.click(fold),
		before: (page) => page.click(fold),
		undo: () => {},
	},
];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Starts watching the page: the next `starts` event is the start of the action. Each frame
 * is timed; the action is shown when `shows` gives an element, and still when nothing that
 * ends is moving in the page any more (a loader that turns for ever does not count).
 */
const watch = (page, shows, starts) =>
	page.evaluate(`(() => {
		const state = { frames: [], last: 0, shown: null, start: null, settled: null, still: 0, stillAt: 0 };
		const begin = (event) => {
			if (state.start !== null) return;

			state.start = event.timeStamp;
			state.last = event.timeStamp;
		};
		const end = () => {
			removeEventListener(${JSON.stringify(starts)}, begin, { capture: true });
			window.__measured = state;
		};
		const frame = (now) => {
			if (state.start !== null) {
				state.frames.push(now - state.last);
				state.last = now;

				const target = ${shows};

				if (target && state.shown === null) state.shown = now - state.start;

				if (target) {
					// anywhere in the page: what moves may be around what is shown
					const isMoving = document
						.getAnimations()
						.some(
							(animation) =>
								animation.playState === 'running' &&
								animation.effect?.getComputedTiming().iterations !== Infinity,
						);

					// a way in starts a frame after what it moves is there: one still
					// frame is not yet the end
					state.still = isMoving ? 0 : state.still + 1;

					if (state.still > 2) {
						state.settled = state.stillAt - state.start;

						return end();
					}
					if (state.still === 1) state.stillAt = now;
				}

				if (now - state.start > 3000) return end();
			}

			requestAnimationFrame(frame);
		};

		window.__measured = null;
		addEventListener(${JSON.stringify(starts)}, begin, { capture: true });
		requestAnimationFrame(frame);
	})()`);

const RUNS = Number(args.runs);
const names = CASES.map(({ name }) => name);
const unknown = (args.only ?? []).filter((name) => !names.includes(name));

if (!/^\d+$/u.test(args.runs) || RUNS < 1)
	throw new Error(
		`--runs must be a whole number of 1 or more, not «${args.runs}»`,
	);

if (unknown.length > 0)
	throw new Error(
		`--only has no case «${unknown.join('», «')}»: it takes ${names.join(', ')}`,
	);

const cases = CASES.filter(
	({ name }) => !args.only?.length || args.only.includes(name),
);

if (!existsSync(join(DIST, 'index.html')))
	throw new Error('No build in dist/: run the build first');

const server = await serve();
const origin = `http://localhost:${server.address().port}${BASE}`;
const browser = await launch();
const rows = [];

try {
	const page = await openPage(browser.port);
	let path;

	for (const item of cases) {
		if (path !== item.path) {
			path = item.path;
			await page.goto(`${origin}${path}`);
			// the page of the catalog is a chunk of its own, and its fonts come after it
			await page.waitFor("document.querySelector('main h2')");
			await page.evaluate('document.fonts.ready.then(() => true)');
			await sleep(500);
		}

		const runs = [];

		for (let run = 0; run < RUNS; run++) {
			await item.before?.(page);
			await sleep(item.before ? 700 : 0);
			await watch(page, item.shows, item.starts ?? 'pointerdown');
			await item.act(page);
			await page.waitFor('window.__measured !== null');
			runs.push(await page.evaluate('window.__measured'));
			await item.undo(page);
			await sleep(700);
		}

		const budget = { ...BUDGET, ...item.budget };
		const row = {
			case: item.name,
			frames: median(runs.map((run) => run.frames.length)),
			'longest frame ms': Math.round(
				median(runs.map((run) => Math.max(0, ...run.frames))),
			),
			'settled ms': Math.round(
				median(runs.map((run) => run.settled ?? 3000)),
			),
			'shown ms': Math.round(
				median(runs.map((run) => run.shown ?? 3000)),
			),
		};

		row.budget = `${budget.shown} / ${budget.settled} / ${budget.frame}`;
		row.ok =
			row['shown ms'] <= budget.shown &&
			row['settled ms'] <= budget.settled &&
			row['longest frame ms'] <= budget.frame
				? 'yes'
				: 'NO';
		rows.push(row);
	}

	await page.close();
} finally {
	await browser.close();
	server.close();
}

const columns = Object.keys(rows[0] ?? {});
const widths = columns.map((column) =>
	Math.max(column.length, ...rows.map((row) => String(row[column]).length)),
);
const line = (cells) =>
	cells.map((cell, index) => String(cell).padEnd(widths[index])).join('  ');

mkdirSync(OUT, { recursive: true });
writeFileSync(
	join(OUT, 'interaction.json'),
	JSON.stringify({ rows, runs: RUNS }, null, '\t'),
);
console.info(
	[
		line(columns),
		...rows.map((row) => line(columns.map((column) => row[column]))),
	].join('\n'),
);
console.info(
	`Medians of ${RUNS} runs each (budget: shown / settled / longest frame); kept in ${relative(ROOT, join(OUT, 'interaction.json'))}`,
);

const over = rows.filter((row) => row.ok !== 'yes');

if (args.budget && over.length > 0) {
	console.error(`Over budget: ${over.map((row) => row.case).join(', ')}`);
	process.exitCode = 1;
}
