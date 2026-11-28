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
import { spawn } from 'node:child_process';
import {
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	statSync,
	writeFileSync,
} from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import {
	extname,
	join,
	normalize,
	relative,
	resolve as resolvePath,
} from 'node:path';
import { parseArgs } from 'node:util';
import { gzipSync } from 'node:zlib';
import lighthouse from 'lighthouse';
import desktopConfig from 'lighthouse/core/config/desktop-config.js';

const ROOT = resolvePath(import.meta.dirname, '..');
const DIST = join(ROOT, 'dist');
const OUT = join(ROOT, '.lighthouse');
const BASE = `/${(process.env.BASE_URL ?? '')
	.split('/')
	.filter(Boolean)
	.map((segment) => `${segment}/`)
	.join('')}`;

const { values: args } = parseArgs({
	options: {
		form: { default: 'both', type: 'string' },
		path: { default: ['/'], multiple: true, type: 'string' },
		runs: { default: '3', type: 'string' },
	},
});

const TYPES = {
	'.css': 'text/css; charset=utf-8',
	'.html': 'text/html; charset=utf-8',
	'.ico': 'image/x-icon',
	'.js': 'text/javascript; charset=utf-8',
	'.json': 'application/json; charset=utf-8',
	'.png': 'image/png',
	'.svg': 'image/svg+xml',
	'.txt': 'text/plain; charset=utf-8',
	'.webmanifest': 'application/manifest+json',
	'.woff2': 'font/woff2',
	'.xml': 'application/xml; charset=utf-8',
};
const COMPRESSED = new Set([
	'.css',
	'.html',
	'.js',
	'.json',
	'.svg',
	'.txt',
	'.webmanifest',
	'.xml',
]);

/** The browser to drive: CHROME_PATH, else the Chrome or Edge installed. */
const browserPath = () => {
	const candidates = [
		process.env.CHROME_PATH,
		String.raw`C:\Program Files\Google\Chrome\Application\chrome.exe`,
		String.raw`C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`,
		'/usr/bin/google-chrome',
		'/usr/bin/chromium',
		'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
	];
	const found = candidates.find(
		(candidate) => candidate && existsSync(candidate),
	);

	if (!found) throw new Error('No Chrome or Edge found: set CHROME_PATH');

	return found;
};

/** `dist/` served as nginx does, on a free port of localhost. */
const serve = () =>
	new Promise((resolve) => {
		const server = createServer((request, response) => {
			const url = new URL(request.url ?? '/', 'http://localhost');
			const inBase = url.pathname.startsWith(BASE)
				? url.pathname.slice(BASE.length - 1)
				: null;
			const send = (status, file, headers = {}) => {
				let body = readFileSync(file);
				const type = TYPES[extname(file)] ?? 'application/octet-stream';

				if (
					COMPRESSED.has(extname(file)) &&
					/\bgzip\b/u.test(request.headers['accept-encoding'] ?? '')
				) {
					body = gzipSync(body);
					headers['content-encoding'] = 'gzip';
				}
				response.writeHead(status, {
					'content-type': type,
					...headers,
				});
				response.end(body);
			};

			if (inBase === null) return response.writeHead(404).end();

			let asked;

			try {
				asked = decodeURIComponent(inBase);
			} catch {
				// an escape that is not one (%E0%A4%A): a wrong request, answered, not thrown
				return response.writeHead(400).end();
			}

			const file = join(DIST, normalize(asked));

			if (relative(DIST, file).startsWith('..'))
				return response.writeHead(404).end();
			if (existsSync(file) && statSync(file).isFile()) {
				const hashed = relative(DIST, file).startsWith('assets');
				const html = extname(file) === '.html';

				return send(200, file, {
					'cache-control': hashed
						? 'public, max-age=31536000, immutable'
						: html
							? 'no-cache, no-store, must-revalidate'
							: 'no-cache',
				});
			}

			// a navigation (no extension) is the SPA; a file that does not exist is a 404
			if (extname(inBase) === '')
				return send(200, join(DIST, 'index.html'), {
					'cache-control': 'no-cache, no-store, must-revalidate',
				});

			response
				.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' })
				.end('Not found');
		});

		server.listen(0, '127.0.0.1', () => resolve(server));
	});

/** The browser in headless mode, its DevTools port open. */
const launch = async () => {
	const profile = mkdtempSync(join(tmpdir(), 'lighthouse-'));
	const port = 9300 + Math.floor(Math.random() * 500);
	const browser = spawn(
		browserPath(),
		[
			'--headless=new',
			`--remote-debugging-port=${port}`,
			`--user-data-dir=${profile}`,
			'--no-first-run',
			'--no-default-browser-check',
			'about:blank',
		],
		{ stdio: 'ignore' },
	);

	for (let attempt = 0; attempt < 50; attempt++) {
		try {
			await fetch(`http://127.0.0.1:${port}/json/version`);

			return {
				port,
				// the profile goes once the browser has let go of its files (Windows keeps them locked)
				close: async () => {
					const exited = new Promise((resolve) => {
						browser.once('exit', resolve);
					});

					browser.kill();
					await exited;
					try {
						rmSync(profile, {
							force: true,
							maxRetries: 10,
							recursive: true,
							retryDelay: 200,
						});
					} catch {
						console.warn(
							`Could not remove the browser profile ${profile}`,
						);
					}
				},
			};
		} catch {
			await new Promise((resolve) => setTimeout(resolve, 200));
		}
	}

	browser.kill();
	throw new Error('The browser did not open its DevTools port');
};

const median = (values) => {
	const sorted = values
		.filter((value) => value !== undefined)
		.toSorted((a, b) => a - b);

	return sorted[Math.floor(sorted.length / 2)];
};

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

			for (let run = 1; run <= Number(args.runs); run++) {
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
	`Medians of ${args.runs} runs each; reports in ${relative(ROOT, OUT)}/`,
);
