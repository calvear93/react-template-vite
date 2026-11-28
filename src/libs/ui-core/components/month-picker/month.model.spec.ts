import { describe, expect, test } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import {
	displayIsoMonth,
	maskPastedMonth,
	maskTypedMonth,
	parseTypedMonth,
} from './month.model.ts';

inChile();

describe(maskTypedMonth, () => {
	test.each([
		{ expected: '1', typed: '1' },
		{ expected: '11', typed: '11' },
		{ expected: '11-2', typed: '112' },
		{ expected: '11-2026', typed: '112026' },
		{ expected: '11-2026', typed: '11/2026' },
		{ expected: 'nov', typed: 'nov' },
	])('shapes «$typed» as «$expected»', ({ expected, typed }) => {
		expect(maskTypedMonth(typed)).toBe(expected);
	});
});

describe(displayIsoMonth, () => {
	test.each([
		{ expected: '11-2026', value: '2026-11' },
		{ expected: '', value: '2026-13' },
		{ expected: '', value: undefined },
	])('writes «$value» as «$expected»', ({ expected, value }) => {
		expect(displayIsoMonth(value)).toBe(expected);
	});
});

describe(parseTypedMonth, () => {
	test.each([
		{ expected: '2026-11', typed: '11-2026' },
		{ expected: '2026-03', typed: '03.2026' },
		{ expected: undefined, typed: '13-2026' },
		{ expected: undefined, typed: '00-2026' },
		{ expected: undefined, typed: '11-202' },
	])('reads «$typed»', ({ expected, typed }) => {
		expect(parseTypedMonth(typed)).toBe(expected);
	});
});

describe(maskPastedMonth, () => {
	test.each([
		{ expected: '03-2026', pasted: '3/2026' },
		{ expected: '03-2026', pasted: ' 03-2026 ' },
		{ expected: '03-2026', pasted: '2026-03' },
		{ expected: '11-2026', pasted: '2026-11' },
		{ expected: undefined, pasted: '0320' },
		{ expected: undefined, pasted: 'marzo 2026' },
	])('takes «$pasted» as «$expected»', ({ expected, pasted }) => {
		expect(maskPastedMonth(pasted)).toBe(expected);
	});
});

describe('the month of other locales', () => {
	test.each([
		{ locale: 'en-US', shown: '11/2026', typed: '11/20' },
		{ locale: 'ja-JP', shown: '2026/11', typed: '2026/11' },
		{ locale: 'de-DE', shown: '11.2026', typed: '11.20' },
	])('writes a month as $locale does: $shown', ({ locale, shown, typed }) => {
		expect(displayIsoMonth('2026-11', locale)).toBe(shown);
		expect(
			maskTypedMonth(locale === 'ja-JP' ? '202611' : '1120', locale),
		).toBe(typed);
		expect(parseTypedMonth(shown, locale)).toBe('2026-11');
	});

	test('takes a month pasted in the order of the locale or as a system writes it', () => {
		expect(maskPastedMonth('3/2026', 'en-US')).toBe('03/2026');
		expect(maskPastedMonth('2026-3', 'en-US')).toBe('03/2026');
		expect(maskPastedMonth('2026/3', 'ja-JP')).toBe('2026/03');
	});
});
