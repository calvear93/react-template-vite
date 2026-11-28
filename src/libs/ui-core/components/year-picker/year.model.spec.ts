import { describe, expect, test } from 'vitest';
import { displayYear, maskTypedYear, parseTypedYear } from './year.model.ts';

describe(maskTypedYear, () => {
	test.each([
		{ expected: '20', typed: '20' },
		{ expected: '2026', typed: ' 2026 ' },
		{ expected: '20a', typed: '20a' },
	])('shapes «$typed» as «$expected»', ({ expected, typed }) => {
		expect(maskTypedYear(typed)).toBe(expected);
	});
});

describe(displayYear, () => {
	test.each([
		{ expected: '2026', value: '2026' },
		{ expected: '', value: '26' },
		{ expected: '', value: undefined },
	])('writes «$value» as «$expected»', ({ expected, value }) => {
		expect(displayYear(value)).toBe(expected);
	});
});

describe(parseTypedYear, () => {
	test.each([
		{ expected: '2026', typed: '2026' },
		{ expected: '2026', typed: ' 2026 ' },
		{ expected: undefined, typed: '202' },
		{ expected: undefined, typed: '20a6' },
	])('reads «$typed»', ({ expected, typed }) => {
		expect(parseTypedYear(typed)).toBe(expected);
	});
});
