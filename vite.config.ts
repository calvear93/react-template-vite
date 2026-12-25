import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import react from '@vitejs/plugin-react';
import { normalizePath, type PluginOption, type UserConfigExport } from 'vite';
import { VitePWA as pwa } from 'vite-plugin-pwa';
import fonts from 'vite-plugin-webfont-dl';
import { uiCore } from './src/libs/ui-core/vite/ui-core.plugin.ts';
import tsconfigJson from './tsconfig.json' with { type: 'json' };

// a JSON module only has a default export
const { compilerOptions: tsconfig } = tsconfigJson;
const FONT_FAMILY = process.env.FONT_FAMILY;
const FONT_WEIGHTS = process.env.FONT_WEIGHTS;
const BASE_PATH = normalizePath(`/${process.env.BASE_URL}`);

// import.meta.env.APP_BUILD_DATE: «Published» of «About». Only a build has it
if (process.env.NODE_ENV === 'production')
	process.env.APP_BUILD_DATE = new Date().toISOString();

export default {
	base: BASE_PATH,
	clearScreen: false,
	envPrefix: 'APP_',
	build: {
		minify: true,
		sourcemap: tsconfig.sourceMap,
		target: 'baseline-widely-available',
		rolldownOptions: {
			output: {
				// the chunks of the UI kit come from uiCore(), with lower priorities
				codeSplitting: {
					groups: [
						{
							name: 'react',
							priority: 100,
							test: /(?:^|\/)(?:react|react-dom)(?:$|\/)/u,
						},
						{
							name: 'router',
							priority: 100,
							test: /node_modules\/react-router/u,
						},
						{
							name: 'store',
							priority: 100,
							test: /node_modules\/jotai/u,
						},
					],
				},
			},
		},
	},
	plugins: [
		// the build rules of the UI kit: its chunks, the order of its cascade layers,
		// the check of what it loads on demand (src/libs/ui-core/vite/)
		uiCore(),
		// llms.txt and a 404 for a missing file: the basics an AI agent reads
		agentFiles(),
		react({ compiler: true }),
		fonts(
			[
				`https://fonts.googleapis.com/css2?family=${FONT_FAMILY}:wght@${FONT_WEIGHTS}&display=swap`,
			],
			{
				// async loading uses an inline onload handler, which the
				// nginx.conf CSP (script-src 'self') blocks: fonts never apply
				async: false,
				injectAsStyleTag: false,
				minifyCss: true,
			},
		),
		pwa({
			disable: process.env.SERVICE_WORKER === 'false',
			// an external registerSW.js: an inline registration script would
			// be blocked by the nginx.conf CSP (script-src 'self')
			injectRegister: 'script',
			manifest: false,
			registerType: 'autoUpdate',
			devOptions: {
				enabled: false,
			},
			workbox: {
				cleanupOutdatedCaches: true,
				sourcemap: tsconfig.sourceMap,
				globPatterns: [
					'**/*.{html,js,css,ico,png,svg,webp,avif,woff2}',
				],
			},
		}),
	],
	preview: {
		open: false,
	},
	server: {
		open: false,
		port: +process.env.PORT!,
	},
} satisfies UserConfigExport;

/**
 * What an AI agent reads of the app, the basics (https://llmstxt.org):
 * - `llms.txt` at the base of the site, written from `src/app/llms.md` with `%APP_NAME%` and
 *   `%BASE_URL%` replaced, in the build and on the dev server;
 * - a 404 for a file that does not exist (a `.txt`, `.json`, `.xml`… or anything under
 *   `/.well-known/`) on the dev and preview servers, as nginx gives one: the SPA fallback answers
 *   navigations only, so an agent asking for `/ai-catalog.json` is told there is none instead of
 *   getting the HTML of the app.
 */
function agentFiles(): PluginOption {
	const SOURCE = 'src/app/llms.md';
	const FILE = /\.(?:json|md|txt|xml)$|\/\.well-known\//u;
	const llms = async () => {
		const source = await readFile(SOURCE, 'utf8');

		return source
			.replace(/^<!--[\s\S]*?-->\s*/u, '')
			.replaceAll('%APP_NAME%', process.env.APP_NAME ?? '')
			.replaceAll('%BASE_URL%', BASE_PATH);
	};
	/** The 404 of a file the server would otherwise answer with index.html. */
	const missing =
		(root: string) =>
		(
			request: { url?: string },
			response: { statusCode: number; end: () => void },
			next: () => void,
		) => {
			const path = new URL(request.url ?? '/', 'http://localhost')
				.pathname;
			const file = path.startsWith(BASE_PATH)
				? path.slice(BASE_PATH.length)
				: path;

			if (
				!FILE.test(path) ||
				/^(?:@|node_modules\/|src\/)/u.test(file) ||
				existsSync(`${root}/${file}`)
			)
				return next();

			response.statusCode = 404;
			response.end();
		};

	return {
		name: 'agent-files',
		configurePreviewServer: (server) => {
			server.middlewares.use(missing(server.config.build.outDir));
		},
		configureServer: (server) => {
			server.middlewares.use(async (request, response, next) => {
				if (request.url?.split('?')[0] !== `${BASE_PATH}llms.txt`)
					return next();

				response.setHeader('Content-Type', 'text/plain; charset=utf-8');
				response.end(await llms());
			});
			server.middlewares.use(missing(server.config.publicDir));
		},
		async generateBundle() {
			this.emitFile({
				fileName: 'llms.txt',
				source: await llms(),
				type: 'asset',
			});
		},
	};
}
