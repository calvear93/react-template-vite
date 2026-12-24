import { describe, expect, test } from 'vitest';
import {
	type HexColor,
	hexToHsv,
	hsvToHex,
	parseHex,
} from './color-picker.model.ts';

describe('color picker model', () => {
	// tests
	test.each<[HexColor, number, number, number]>([
		['#ff0000', 0, 1, 1],
		['#00ff00', 120, 1, 1],
		['#0000ff', 240, 1, 1],
		['#ffff00', 60, 1, 1],
		['#ff00ff', 300, 1, 1],
		['#000000', 0, 0, 0],
		['#ffffff', 0, 0, 1],
	])('%s is the hue %d', (hex, h, s, v) => {
		expect(hexToHsv(hex)).toStrictEqual({ h, s, v });
		expect(hsvToHex({ h, s, v })).toBe(hex);
	});

	test('a colour comes back as it was', () => {
		for (const hex of ['#3b82f6', '#7a56c8', '#0b0c0d', '#fedcba'] as const)
			expect(hsvToHex(hexToHsv(hex))).toBe(hex);
	});

	test('what is out of the scale is brought into it', () => {
		expect(hsvToHex({ h: -120, s: 4, v: 2 })).toBe('#0000ff');
		expect(hsvToHex({ h: 360, s: 1, v: 1 })).toBe('#ff0000');
	});

	test.each([
		['3B82F6', '#3b82f6'],
		[' #abc ', '#aabbcc'],
		['#12', undefined],
		['red', undefined],
	])('reads %s', (text, expected) => {
		expect(parseHex(text)).toBe(expected);
	});
});
