import { describe, expect, test } from 'vitest';
import {
	findIcons,
	ICON_CATALOG,
	ICON_CATEGORIES,
	type IconCategory,
} from './icon-picker.model.ts';

const names = (category: IconCategory | undefined, search: string) =>
	findIcons(category, search, false).map(({ name }) => name);

describe('icon picker model', () => {
	// tests
	test('offers each icon once, health first', () => {
		const all = names(undefined, '');

		expect(new Set(all).size).toBe(all.length);
		expect(all[0]).toBe('health');
		expect([...ICON_CATEGORIES].sort()).toStrictEqual(
			Object.keys(ICON_CATALOG).sort(),
		);
	});

	test('finds an icon by its other words, without accents, in its category', () => {
		expect(names(undefined, 'vacuna')).toStrictEqual(['syringe']);
		expect(names('health', 'PILDORA')).toStrictEqual(['pill']);
		expect(names('office', 'pildora')).toStrictEqual([]);
	});

	test('names an icon by the first part of its text alone', () => {
		expect(findIcons(undefined, 'syringe', false)).toStrictEqual([
			{ label: 'Syringe', name: 'syringe' },
		]);
	});

	test('is searched in both languages, and named in the one asked for', () => {
		expect(findIcons(undefined, 'syringe', true)).toStrictEqual([
			{ label: 'Jeringa', name: 'syringe' },
		]);
		expect(findIcons(undefined, 'jeringa', false)).toStrictEqual([
			{ label: 'Syringe', name: 'syringe' },
		]);
	});
});
