import { describe, expect, test } from 'vitest';
import { endSlotColumn, usedColumns } from './end-slot.model.ts';

const grid = { column: 190, columns: 4, gap: 16 };

describe(endSlotColumn, () => {
	test('takes the rest of a last row with room for it', () => {
		expect(endSlotColumn({ ...grid, needed: 40, used: 1 })).toBe('2 / -1');
		expect(endSlotColumn({ ...grid, needed: 40, used: 3 })).toBe('4 / -1');
	});

	test('takes a row of its own when the last row is full', () => {
		expect(endSlotColumn({ ...grid, needed: 40, used: 4 })).toBe('1 / -1');
	});

	test('takes a row of its own when its content does not fit in the free columns', () => {
		// one free column is 190 px; two are 190 + 16 + 190
		expect(endSlotColumn({ ...grid, needed: 300, used: 3 })).toBe('1 / -1');
		expect(endSlotColumn({ ...grid, needed: 300, used: 2 })).toBe('3 / -1');
	});

	test('takes a row of its own with one column, or no field', () => {
		expect(
			endSlotColumn({
				column: 300,
				columns: 1,
				gap: 16,
				needed: 40,
				used: 1,
			}),
		).toBe('1 / -1');
		expect(endSlotColumn({ ...grid, needed: 40, used: 0 })).toBe('1 / -1');
	});
});

describe(usedColumns, () => {
	test('counts the columns up to where the last field ends', () => {
		expect(usedColumns({ ...grid, end: 190 })).toBe(1);
		expect(usedColumns({ ...grid, end: 396 })).toBe(2);
		// a field that spans two columns, from the first
		expect(usedColumns({ ...grid, end: 396.4 })).toBe(2);
		expect(usedColumns({ ...grid, end: 808 })).toBe(4);
	});

	test('stays within the grid', () => {
		expect(usedColumns({ ...grid, end: 0 })).toBe(0);
		expect(usedColumns({ ...grid, end: 2000 })).toBe(4);
		expect(usedColumns({ ...grid, column: 0, end: 100 })).toBe(0);
	});
});
