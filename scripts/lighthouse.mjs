/**
 * Measures the production build with Lighthouse, as a person on a phone and on a desktop
 * would get it: `dist/` served the way nginx serves it (gzip, long cache for hashed assets,
 * the SPA fallback only for navigations, a 404 for a missing file), Lighthouse run on the
 * Chrome or Edge installed (no browser is downloaded), several runs per form factor and
 * their medians printed. The reports go to `.lighthouse/` (gitignored).
 *
 * Never measure the dev server: it serves every module unbundled and a development React,
 * and its numbers say nothing about what the app costs in production.
 *
 * Usage (after a build; `pnpm perf:lighthouse` builds first):
 *   node scripts/lighthouse.mjs [--runs 3] [--form mobile|desktop|both] [--path /] [--path /ui]
 * `CHROME_PATH` picks the browser; `BASE_URL` (set by the env loader) is the base of the app.
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, relative, resolve as resolvePath } from 'node:path';
import { parseArgs } from 'node:util';
import lighthouse from 'lighthouse';
import desktopConfig from 'lighthouse/core/config/desktop-config.js';
import { BASE, DIST, launch, median, serve } from './serve-dist.lib.mjs';

const ROOT = resolvePath(import.meta.dirname, '..');
const OUT = join(ROOT, '.lighthouse');
const { values: args } = parseArgs({
	options: {
		form: { default: 'both', type: 'string' },
		path: { default: ['/'], multiple: true, type: 'string' },
		runs: { default: '3', type: 'string' },
	},
});

const RUNS = Number(args.runs);

if (!/^\d+$/u.test(args.runs) || RUNS < 1)
	throw new Error(
		`--runs must be a whole number of 1 or more, not «${args.runs}»`,
	);

if (!existsSync(join(DIST, 'index.html')))
	throw new Error('No build in dist/: run the build first');

mkdirSync(OUT, { recursive: true });

const server = await serve();
const origin = `http://localhost:${server.address().port}`;
const browser = await launch();
const forms = args.form === 'both' ? ['mobile', 'desktop'] : [args.form];
const rows = [];

try {
	for (const path of args.path)
		for (const form of forms) {
			const runs = [];

			for (let run = 1; run <= RUNS; run++) {
				const url = `${origin}${BASE}${path.replace(/^\//u, '')}`;
				const { lhr, report } = await lighthouse(
					url,
					{
						logLevel: 'error',
						output: ['html', 'json'],
						port: browser.port,
					},
					form === 'desktop' ? desktopConfig : undefined,
				);
				const name = `${form}${path.replaceAll(/\W+/gu, '-')}-${run}`;

				writeFileSync(join(OUT, `${name}.report.html`), report[0]);
				writeFileSync(join(OUT, `${name}.report.json`), report[1]);
				runs.push(lhr);
			}

			const metric = (id) =>
				median(runs.map((lhr) => lhr.audits[id]?.numericValue));
			const category = (id) =>
				median(runs.map((lhr) => lhr.categories[id]?.score));
			const agentic = runs.at(-1).categories['agentic-browsing'];

			rows.push({
				a11y: Math.round(category('accessibility') * 100),
				CLS: metric('cumulative-layout-shift')?.toFixed(3),
				'FCP ms': Math.round(metric('first-contentful-paint')),
				form,
				KB: Math.round(metric('total-byte-weight') / 1024),
				'LCP ms': Math.round(metric('largest-contentful-paint')),
				path,
				perf: Math.round(category('performance') * 100),
				'SI ms': Math.round(metric('speed-index')),
				'TBT ms': Math.round(metric('total-blocking-time')),
				agentic: agentic
					? agentic.auditRefs
							.map((ref) => runs.at(-1).audits[ref.id])
							.filter((audit) => audit.score !== null)
							.map((audit) => `${audit.id}:${audit.score}`)
							.join(' ')
					: '—',
			});
		}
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

console.info(
	[
		line(columns),
		...rows.map((row) => line(columns.map((column) => row[column]))),
	].join('\n'),
);
console.info(
	`Medians of ${RUNS} runs each; reports in ${relative(ROOT, OUT)}/`,
);
