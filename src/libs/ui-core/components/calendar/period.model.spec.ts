import { describe, expect, test } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import {
	addToIsoMonth,
	addToIsoYear,
	clampPeriod,
	decadeLabel,
	decadeOf,
	isIsoYear,
	isoMonthParts,
	monthCells,
	toIsoMonth,
	yearCells,
} from './period.model.ts';

inChile();

describe(toIsoMonth, () => {
	test('writes a month as YYYY-MM', () => {
		expect(toIsoMonth(2026, 3)).toBe('2026-03');
		expect(toIsoMonth(987, 12)).toBe('0987-12');
	});
});

describe(isoMonthParts, () => {
	test.each([
		{ expected: [2026, 11], value: '2026-11' },
		{ expected: undefined, value: '2026-13' },
		{ expected: undefined, value: '2026-00' },
		{ expected: undefined, value: '2026-1' },
		{ expected: undefined, value: '2026-11-05' },
		{ expected: undefined, value: '' },
		{ expected: undefined, value: null },
	])('reads «$value»', ({ expected, value }) => {
		expect(isoMonthParts(value)).toStrictEqual(expected);
	});
});

describe(addToIsoMonth, () => {
	test.each([
		{ expected: '2026-12', months: 1, value: '2026-11' },
		{ expected: '2027-01', months: 2, value: '2026-11' },
		{ expected: '2025-12', months: -1, value: '2026-01' },
		{ expected: '2016-11', months: -120, value: '2026-11' },
	])('adds $months to $value', ({ expected, months, value }) => {
		expect(addToIsoMonth(value, months)).toBe(expected);
	});

	test('starts from 1970 for a text that is no month', () => {
		expect(addToIsoMonth('nada', 1)).toBe('1970-02');
	});

	test.each([
		{ expected: '0000-01', months: -1, value: '0000-01' },
		{ expected: '0000-01', months: -30, value: '0001-03' },
		{ expected: '0000-12', months: 11, value: '0000-01' },
		{ expected: '9999-12', months: 1, value: '9999-12' },
		{ expected: '9999-12', months: 24, value: '9998-06' },
	])(
		'stops at the first and the last month four digits write: $value plus $months',
		({ expected, months, value }) => {
			expect(addToIsoMonth(value, months)).toBe(expected);
			expect(isoMonthParts(addToIsoMonth(value, months))).toBeDefined();
		},
	);
});

describe(addToIsoYear, () => {
	test.each([
		{ expected: '2036', value: '2026', years: 10 },
		{ expected: '2016', value: '2026', years: -10 },
		{ expected: '0005', value: '0015', years: -10 },
		{ expected: '0000', value: '0005', years: -10 },
		{ expected: '9999', value: '9995', years: 10 },
	])('adds $years to $value', ({ expected, value, years }) => {
		expect(addToIsoYear(value, years)).toBe(expected);
		expect(isIsoYear(addToIsoYear(value, years))).toBe(true);
	});

	test.each(['nada', '', '26', '2026-11'])(
		'starts from 1970 for a text that is no year: «%s»',
		(value) => {
			expect(addToIsoYear(value, 1)).toBe('1971');
			expect(addToIsoYear(value, -10)).toBe('1960');
		},
	);
});

describe(isIsoYear, () => {
	test.each([
		{ expected: true, value: '2026' },
		{ expected: false, value: '202' },
		{ expected: false, value: '20266' },
		{ expected: false, value: undefined },
	])('says whether «$value» is a year', ({ expected, value }) => {
		expect(isIsoYear(value)).toBe(expected);
	});
});

describe(clampPeriod, () => {
	test('keeps a period between its limits', () => {
		expect(clampPeriod('2026-05', '2026-01', '2026-12')).toBe('2026-05');
		expect(clampPeriod('2025-05', '2026-01', '2026-12')).toBe('2026-01');
		expect(clampPeriod('2027-05', '2026-01', '2026-12')).toBe('2026-12');
	});
});

describe(monthCells, () => {
	test('gives the twelve months of a year, named and said with their year', () => {
		const cells = monthCells(2026);

		expect(cells).toHaveLength(12);
		expect(cells[0]).toStrictEqual({
			label: 'Enero',
			spoken: 'enero de 2026',
			value: '2026-01',
		});
		expect(cells[10]?.value).toBe('2026-11');
	});
});

describe(yearCells, () => {
	test('gives the ten years of the decade of a year', () => {
		const cells = yearCells(2026);

		expect(cells.map((cell) => cell.value)).toStrictEqual([
			'2020',
			'2021',
			'2022',
			'2023',
			'2024',
			'2025',
			'2026',
			'2027',
			'2028',
			'2029',
		]);
		expect(cells[6]).toStrictEqual({
			label: '2026',
			spoken: '2026',
			value: '2026',
		});
	});
});

describe(decadeOf, () => {
	test('is the first year of the decade', () => {
		expect(decadeOf(2026)).toBe(2020);
		expect(decadeOf(2030)).toBe(2030);
	});
});

describe(decadeLabel, () => {
	test('says the decade as a range of years, without grouping', () => {
		expect(decadeLabel(2026)).toMatch(/^2020\D+2029$/u);
	});
});
