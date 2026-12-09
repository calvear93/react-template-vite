import { createElement } from 'react';
import { afterEach, describe, expect, test } from 'vitest';
import {
	nodeText,
	rangeBetween,
	readView,
	visibleColumns,
	withSelection,
	writeView,
} from './data-table.model.ts';

describe('data-table.model', () => {
	// hooks
	afterEach(() => localStorage.clear());

	// tests
	test('reads the text of what is drawn, through its elements', () => {
		expect(nodeText('LM-1001')).toBe('LM-1001');
		expect(nodeText(7)).toBe('7');
		expect(
			nodeText(
				createElement('span', null, [
					'Folio ',
					createElement('b', { key: 'b' }, 1001),
				]),
			),
		).toBe('Folio 1001');
		expect(nodeText(null)).toBe('');
		expect(nodeText(true)).toBe('');
	});

	test('gives the same columns when none is hidden, else the ones in sight', () => {
		const columns = [{ id: 'folio' }, { id: 'worker' }];

		expect(visibleColumns(columns, [])).toBe(columns);
		expect(visibleColumns(columns, ['folio', 'gone'])).toStrictEqual([
			{ id: 'worker' },
		]);
	});

	test('adds rows to a selection once, and takes them away', () => {
		expect(withSelection([9, 1], [1, 2], true)).toStrictEqual([9, 1, 2]);
		expect(withSelection([9, 1], [1, 2], false)).toStrictEqual([9]);
	});

	test('gives the rows between two of them, whichever comes first', () => {
		expect(rangeBetween([1, 2, 3, 4], 2, 4)).toStrictEqual([2, 3, 4]);
		expect(rangeBetween([1, 2, 3, 4], 4, 2)).toStrictEqual([2, 3, 4]);
		// nothing pressed before, or a row that left the page: the one pressed
		expect(rangeBetween([1, 2, 3], undefined, 3)).toStrictEqual([3]);
		expect(rangeBetween([1, 2, 3], 8, 3)).toStrictEqual([3]);
	});

	test('keeps a view and reads it back', () => {
		writeView('view', { density: 'compact', hidden: ['days'] });

		expect(readView('view')).toStrictEqual({
			density: 'compact',
			hidden: ['days'],
		});
		expect(readView(undefined)).toStrictEqual({});
		expect(readView('other')).toStrictEqual({});

		writeView(undefined, { density: 'compact', hidden: [] });

		expect(localStorage).toHaveLength(1);
	});

	test('leaves out what is not a view', () => {
		localStorage.setItem('view', '{"density":"huge","hidden":[1]}');

		expect(readView('view')).toStrictEqual({
			density: undefined,
			hidden: undefined,
		});

		localStorage.setItem('view', 'not json');

		expect(readView('view')).toStrictEqual({});
	});
});
