import { describe, expect, test } from 'vitest';
import { SPINNER_SIZES, SPINNER_VARIANTS } from './spinner.variants.ts';

describe('spinner variants', () => {
	test('start with the core of a control, then the drops of an area', () => {
		expect(SPINNER_VARIANTS.slice(0, 2)).toStrictEqual(['core', 'drops']);
	});

	test('are seven, each named once', () => {
		expect(SPINNER_VARIANTS).toHaveLength(7);
		expect(new Set(SPINNER_VARIANTS).size).toBe(7);
	});

	test('come in three sizes, from the one of a control', () => {
		expect(SPINNER_SIZES).toStrictEqual(['sm', 'md', 'lg']);
	});
});
