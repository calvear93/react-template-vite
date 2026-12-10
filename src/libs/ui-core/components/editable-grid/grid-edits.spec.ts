import { describe, expect, test, vi } from 'vitest';
import {
	blankCells,
	type GridCells,
	type GridRow,
	toGridRow,
} from './editable-grid.model.ts';
import { type GridChange, type GridCore } from './editable-grid.store.ts';
import { createEdits } from './grid-edits.ts';

const KEYS = ['code', 'name', 'place'];

/**
 * The edits over a core that keeps what each change asks for, as it asks: the selection
 * is not clamped here, as the store would.
 */
const build = () => {
	const changes: GridChange[] = [];
	let lastId = 0;
	let rows = [toGridRow(++lastId, blankCells(KEYS))];
	const core = {
		lookups: { retry: vi.fn() },
		remember: vi.fn(),
		blankRow: () => toGridRow(++lastId, blankCells(KEYS)),
		columns: () => KEYS.map((key) => ({ key, label: key })),
		config: () => ({ maxRows: 10 }),
		keys: () => KEYS,
		state: () => ({ rows, selection: null }),
		withoutErrors: () => new Map(),
		apply: (next: readonly GridRow[], change?: GridChange) => {
			rows = [...next];
			if (change) changes.push(change);
		},
		makeRow: (cells?: GridCells) =>
			toGridRow(++lastId, cells ?? blankCells(KEYS)),
	} as unknown as GridCore;

	return { changes, edits: createEdits(core) };
};

describe('createEdits', () => {
	test('asks for a selection that ends at the last column when the pasted block is wider', () => {
		const { changes, edits } = build();

		// four columns from the second one: only two fit
		edits.pasteBlock('1\t2\t3\t4', 0, 1);

		expect(changes.at(-1)?.selection).toStrictEqual({
			anchor: { col: 1, row: 0 },
			focus: { col: 2, row: 0 },
		});
	});
});
