import { describe, expect, test } from 'vitest';
import { addTags, splitTags } from './tags-input.model.ts';

const refusals = {
	duplicate: (tag: string) => `${tag} repetida`,
	max: (max: number) => `máximo ${max}`,
};

describe(addTags, () => {
	// tests
	test('adds each new tag once, accents and case aside', () => {
		expect(
			addTags(['Ñuñoa'], ['nunoa', 'Maipú', 'maipu'], { refusals }),
		).toStrictEqual({
			added: ['Maipú'],
			left: ['nunoa', 'maipu'],
			message: 'nunoa repetida',
			tags: ['Ñuñoa', 'Maipú'],
		});
	});

	test('skips a repeated tag quietly when asked to', () => {
		expect(
			addTags(['uno'], ['uno', 'dos'], {
				refusals,
				skipDuplicates: true,
			}),
		).toStrictEqual({
			added: ['dos'],
			left: [],
			message: undefined,
			tags: ['uno', 'dos'],
		});
	});

	test('refuses what validate rejects and what goes past the limit, keeping the first reason', () => {
		expect(
			addTags([], ['x', 'uno', 'dos', 'tres'], {
				maxTags: 2,
				refusals,
				validate: (tag) => (tag.length < 2 ? 'corta' : undefined),
			}),
		).toStrictEqual({
			added: ['uno', 'dos'],
			left: ['x', 'tres'],
			message: 'corta',
			tags: ['uno', 'dos'],
		});
	});
});

describe(splitTags, () => {
	// tests
	test('cuts a text at its commas, semicolons and lines', () => {
		expect(splitTags(' uno, dos;\r\ntres,, ; ')).toStrictEqual([
			'uno',
			'dos',
			'tres',
		]);
	});
});
