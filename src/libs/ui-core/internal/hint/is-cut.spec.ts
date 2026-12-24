import { describe, expect, test } from 'vitest';
import { isCut } from './is-cut.ts';

const boxOf = (clientWidth: number, scrollWidth: number) =>
	({ clientWidth, scrollWidth }) as Element;

describe(isCut, () => {
	// tests
	test('tells a text wider than its box from one that fits', () => {
		expect(isCut(boxOf(80, 120))).toBeTruthy();
		expect(isCut(boxOf(80, 80))).toBeFalsy();
	});

	test('takes what is not drawn as cut', () => {
		expect(isCut(boxOf(0, 0))).toBeTruthy();
		expect(isCut(null)).toBeTruthy();
	});
});
