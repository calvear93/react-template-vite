import { createRoutes, matchRoutes } from '#libs/router';
import {
	ICON_NAMES,
	tutorialProblems,
	type TutorialsFile,
} from '#libs/ui-core';
import { describe, expect, test } from 'vitest';
import { z } from 'zod';
import { routes } from '../app/app.routes.tsx';

/** The tutorials of the application (src/app/tutorials.json), if it has them. */
const [content] = Object.values(
	import.meta.glob<TutorialsFile>('../app/tutorials.json', {
		eager: true,
		import: 'default',
	}),
);

const [schema] = Object.values(
	import.meta.glob<Parameters<typeof z.fromJSONSchema>[0]>(
		'../libs/ui-core/components/tour/tutorials.schema.json',
		{ eager: true, import: 'default' },
	),
);

/** The parts named with `data-tour`, in the application and in the shell of the kit. */
const parts = new Set(
	Object.values(
		import.meta.glob<string>(
			[
				'../**/*.tsx',
				'!../**/*.{spec,test}.tsx',
				'!../app/pages/ui-catalog/**',
			],
			{ eager: true, import: 'default', query: '?raw' },
		),
	).flatMap((source) =>
		[
			...source.matchAll(
				/data-tour(?:=|':\s*)\{?["'`](?<names>[^"'`]+)/gu,
			),
		].flatMap(({ groups }) => groups?.names.split(' ') ?? []),
	),
);

const pages = createRoutes(routes.app);

/** Whether a route of the application, other than one for anything else (`*`), has this path. */
const hasPage = (path: string) => {
	const match = matchRoutes(pages, path)?.at(-1);

	return match !== undefined && match.route.path !== '*';
};

/**
 * A tutorial that names a part, a page or an icon that is not there fails here, not
 * in front of somebody. An application without tutorials has nothing to check.
 */
describe('the tutorials of the application', () => {
	test('find the parts the shell of the kit names', () => {
		expect([...parts]).toStrictEqual(
			expect.arrayContaining(['side-menu', 'user-menu']),
		);
	});

	test('are told a page of the application from one that is not', () => {
		expect(hasPage('/')).toBe(true);
		expect(hasPage('/there-is-no-such-page')).toBe(false);
	});

	test('follow their schema', () => {
		// what the converter does not know, `tutorialProblems` checks
		const { error } = z.fromJSONSchema(schema).safeParse(
			content ?? {
				tutorials: [
					{
						id: 'a',
						steps: [{ text: 'a', title: 'A' }],
						title: 'A',
					},
				],
			},
		);

		expect(error).toBeUndefined();
	});

	test('light parts, go to pages and use icons that exist', () => {
		expect(
			tutorialProblems(content?.tutorials ?? [], {
				hasPage,
				icons: ICON_NAMES,
				hasPart: (name) => parts.has(name),
			}),
		).toStrictEqual([]);
	});
});
