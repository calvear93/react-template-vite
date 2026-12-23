/**
 * What the scripts that measure the production build share: `dist/` served the way nginx
 * serves it (gzip, long cache for hashed assets, the SPA fallback only for navigations, a 404
 * for a missing file), and the Chrome or Edge installed, opened headless with its DevTools
 * port (no browser is downloaded).
 */
import { spawn } from 'node:child_process';
import {
	existsSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	statSync,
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
import { gzipSync } from 'node:zlib';

/** The build that is served. */
export const DIST = join(resolvePath(import.meta.dirname, '..'), 'dist');

/** The base of the app, as the env loader gives it (`BASE_URL`): `/` or `/base/`. */
export const BASE = `/${(process.env.BASE_URL ?? '')
	.split('/')
	.filter(Boolean)
	.map((segment) => `${segment}/`)
	.join('')}`;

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
export const serve = () =>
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

/**
 * The browser in headless mode, its DevTools port open. `flags` are added to its command line.
 */
export const launch = async (flags = []) => {
	const profile = mkdtempSync(join(tmpdir(), 'measure-'));
	const port = 9300 + Math.floor(Math.random() * 500);
	const browser = spawn(
		browserPath(),
		[
			'--headless=new',
			`--remote-debugging-port=${port}`,
			`--user-data-dir=${profile}`,
			'--no-first-run',
			'--no-default-browser-check',
			...flags,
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

/** The value in the middle; what is undefined does not count. */
export const median = (values) => {
	const sorted = values
		.filter((value) => value !== undefined)
		.toSorted((a, b) => a - b);

	return sorted[Math.floor(sorted.length / 2)];
};
