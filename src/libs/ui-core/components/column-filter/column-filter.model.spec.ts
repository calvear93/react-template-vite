import { describe, expect, test } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import {
	columnValues,
	matchesColumnFilter,
	searchOptions,
	toColumnFilterOptions,
} from './column-filter.model.ts';

inChile();

describe(columnValues, () => {
	// tests
	test('gives each value once, in the order of the language', () => {
		const rows = [
			{ state: 'Cerrada' },
			{ state: 'Abierta' },
			{ state: 'Ética' },
			{ state: 'Cerrada' },
			{ state: 'En revisión' },
		];

		expect(columnValues(rows, (row) => row.state)).toStrictEqual([
			'Abierta',
			'Cerrada',
			'En revisión',
			'Ética',
		]);
	});

	test('keeps a row without a value as the empty text, last', () => {
		const rows = [
			{ unit: null },
			{ unit: 'Urgencia' },
			{ unit: undefined },
		];

		expect(columnValues(rows, (row) => row.unit)).toStrictEqual([
			'Urgencia',
			'',
		]);
	});

	test('reads numbers as their text', () => {
		expect(
			columnValues([{ year: 2026 }, { year: 2025 }], (row) => row.year),
		).toStrictEqual(['2025', '2026']);
	});
});

describe(matchesColumnFilter, () => {
	// tests
	test('lets every value through while nothing is chosen', () => {
		expect(matchesColumnFilter('Abierta', [])).toBe(true);
	});

	test('lets through only the values chosen', () => {
		expect(matchesColumnFilter('Abierta', ['Abierta'])).toBe(true);
		expect(matchesColumnFilter('Cerrada', ['Abierta'])).toBe(false);
	});

	test('reads a missing value as the empty text', () => {
		expect(matchesColumnFilter(null, [''])).toBe(true);
		expect(matchesColumnFilter(undefined, ['Abierta'])).toBe(false);
	});
});

describe(toColumnFilterOptions, () => {
	// tests
	test('takes texts and options alike, a text being its own label', () => {
		expect(
			toColumnFilterOptions([
				'Abierta',
				{ label: 'Sin unidad', value: '' },
			]),
		).toStrictEqual([
			{ label: 'Abierta', value: 'Abierta' },
			{ label: 'Sin unidad', value: '' },
		]);
	});
});

describe(searchOptions, () => {
	// tests
	const options = toColumnFilterOptions(['Pérez', 'Muñoz', 'Pereira']);

	test('finds a part of the label, accents and case aside', () => {
		expect(
			searchOptions(options, ' pere').map((option) => option.value),
		).toStrictEqual(['Pérez', 'Pereira']);
		expect(searchOptions(options, 'MUNOZ')).toHaveLength(1);
	});

	test('gives them all for an empty search', () => {
		expect(searchOptions(options, '  ')).toBe(options);
	});

	test('finds every word of the search, in any order', () => {
		const people = toColumnFilterOptions(['Juan Pérez', 'Ana Pérez']);

		expect(
			searchOptions(people, 'perez juan').map((option) => option.value),
		).toStrictEqual(['Juan Pérez']);
	});
});
