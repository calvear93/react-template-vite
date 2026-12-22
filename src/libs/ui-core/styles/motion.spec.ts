import { globSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';

/** What the compositor moves by itself: neither a layout nor a paint at each frame. */
const CHEAP = new Set(['opacity', 'rotate', 'scale', 'transform', 'translate']);

/** The edge of the side bar: a small box, laid out alone while the page only slides. */
const LAID_OUT = new Set(['edge', 'edge-back']);

const KIT = join(import.meta.dirname, '..');

/** The keyframes of a stylesheet: their name and the properties they move. */
const keyframesOf = (css: string) =>
	css
		.split('@keyframes ')
		.slice(1)
		.map((rest) => {
			// as Prettier writes them: one tab in, closed at that same depth
			const [body = ''] = rest.split(/^\t\}/mu);
			const [name = ''] = body.split(' ');

			return {
				name,
				properties: [
					...body.matchAll(/^\t+(?<property>[-a-z]+):/gmu),
				].map(({ groups }) => groups?.property ?? ''),
			};
		});

const KEYFRAMES = globSync('**/*.css', { cwd: KIT }).flatMap((file) =>
	keyframesOf(readFileSync(join(KIT, file), 'utf8')).map((keyframes) => ({
		...keyframes,
		file: file.replaceAll('\\', '/'),
	})),
);

describe('the keyframes of the kit', () => {
	test('are read from its stylesheets', () => {
		expect(KEYFRAMES.length).toBeGreaterThan(20);
		expect(
			KEYFRAMES.every(({ properties }) => properties.length > 0),
		).toBeTruthy();
	});

	test.each(KEYFRAMES.filter(({ name }) => !LAID_OUT.has(name)))(
		'«$name» of $file moves without laying out nor painting',
		({ properties }) => {
			expect(
				properties.filter((property) => !CHEAP.has(property)),
			).toStrictEqual([]);
		},
	);
});
