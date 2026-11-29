import { describe, expect, test } from 'vitest';
import { SPINNER_SIZES, SPINNER_VARIANTS } from './spinner.variants.ts';

describe('spinner variants', () => {
	test('start with the pulse of the kit and keep the ring it had', () => {
		expect(SPINNER_VARIANTS[0]).toBe('pulse');
		expect(SPINNER_VARIANTS).toContain('ring');
	});

	test('are twelve, each named once', () => {
		expect(SPINNER_VARIANTS).toHaveLength(12);
		expect(new Set(SPINNER_VARIANTS).size).toBe(12);
	});

	test('come in three sizes, from the one of a control', () => {
		expect(SPINNER_SIZES).toStrictEqual(['sm', 'md', 'lg']);
	});
});
