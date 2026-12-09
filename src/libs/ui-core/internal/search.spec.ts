import { describe, expect, test } from 'vitest';
import { fold } from './fold.ts';
import { hasWords, searchWords } from './search.ts';

describe(searchWords, () => {
	test.each([
		['', []],
		['   ', []],
		['Pérez', ['perez']],
		['  Pérez   JUAN ', ['perez', 'juan']],
	])('reads «%s» as %j', (query, words) => {
		expect(searchWords(query)).toStrictEqual(words);
	});
});

describe(hasWords, () => {
	const text = fold('Juan Pérez Soto');

	test.each([
		['perez juan', true],
		['juan perez', true],
		['SOT', true],
		['perez ana', false],
		['', true],
	])('finds «%s» in a name: %s', (query, found) => {
		expect(hasWords(text, searchWords(query))).toBe(found);
	});
});
