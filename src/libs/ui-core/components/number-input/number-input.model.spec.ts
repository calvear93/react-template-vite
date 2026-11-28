import { describe, expect, test } from 'vitest';
import {
	cleanNumber,
	decimalSeparator,
	formatNumberText,
	parseNumber,
	stepNumber,
} from './number-input.model.ts';

const MEASURE = { decimals: 1, negative: false };
const CHILE = 'es-CL';

describe('number-input.model', () => {
	test.each([
		{ locale: 'es-CL', separator: ',' },
		{ locale: 'en', separator: '.' },
	])(
		'the decimal separator of $locale is «$separator»',
		({ locale, separator }) => {
			expect(decimalSeparator(locale)).toBe(separator);
		},
	);

	test('keeps, reads and shows a number with the dot of English', () => {
		expect(cleanNumber('36,5', MEASURE, 'en')).toBe('36.5');
		expect(parseNumber('36.5', 'en')).toBe(36.5);
		expect(formatNumberText(36.5, 1, 'en')).toBe('36.5');
	});

	test.each([
		{ shape: MEASURE, text: '36,5', typed: '36,5' },
		{ shape: MEASURE, text: '36,5', typed: '36.5' },
		{ shape: MEASURE, text: '36,5', typed: '36,55' },
		{ shape: MEASURE, text: '3,6', typed: '3,6,5' },
		{ shape: MEASURE, text: '7', typed: 'a7 kg' },
		{ shape: MEASURE, text: '4', typed: '-4' },
		{ shape: { decimals: 0, negative: true }, text: '-4', typed: '-4' },
		{ shape: { decimals: 0, negative: true }, text: '4', typed: '4-' },
		{ shape: { decimals: 0, negative: false }, text: '125', typed: '12,5' },
		{ shape: { decimals: 2, negative: false }, text: ',5', typed: ',5' },
	])('keeps «$typed» as «$text»', ({ shape, text, typed }) => {
		expect(cleanNumber(typed, shape, CHILE)).toBe(text);
	});

	test.each([
		{ text: '', value: null },
		{ text: '-', value: null },
		{ text: ',', value: null },
		{ text: '36,5', value: 36.5 },
		{ text: '-2', value: -2 },
		{ text: ',5', value: 0.5 },
		{ text: '7,', value: 7 },
	])('reads «$text» as $value', ({ text, value }) => {
		expect(parseNumber(text, CHILE)).toBe(value);
	});

	test.each([
		{ decimals: 1, text: '', value: null },
		{ decimals: 1, text: '', value: undefined },
		{ decimals: 1, text: '36,5', value: 36.5 },
		{ decimals: 1, text: '36', value: 36 },
		{ decimals: 0, text: '12500', value: 12_500 },
		{ decimals: 2, text: '1,26', value: 1.256 },
	])(
		'shows $value with $decimals decimals as «$text»',
		({ decimals, text, value }) => {
			expect(formatNumberText(value, decimals, CHILE)).toBe(text);
		},
	);

	test.each([
		{ current: 0.2, delta: 0.1, limits: { decimals: 1 }, next: 0.3 },
		{ current: null, delta: 1, limits: { decimals: 0 }, next: 0 },
		{ current: null, delta: 1, limits: { decimals: 0, min: 30 }, next: 30 },
		{
			current: null,
			delta: -1,
			limits: { decimals: 0, max: -5 },
			next: -5,
		},
		{ current: 9, delta: 5, limits: { decimals: 0, max: 10 }, next: 10 },
		{ current: 1, delta: -5, limits: { decimals: 0, min: 0 }, next: 0 },
	])(
		'moves $current by $delta to $next',
		({ current, delta, limits, next }) => {
			expect(stepNumber(current, delta, limits)).toBe(next);
		},
	);
});
