import { describe, expect, test, vi } from 'vitest';
import { type EditableGridColumn } from './editable-grid.model.ts';
import { createGridStore, type GridConfig } from './editable-grid.store.ts';

const COLUMNS: readonly EditableGridColumn[] = [
	{ inherit: true, key: 'order', placeholder: 'H…', title: 'Pedido' },
	{ key: 'code', title: 'Código' },
	{
		key: 'place',
		title: 'Local',
		transform: (value) => value.toUpperCase(),
	},
];

const LIMITS = { emptyRows: 3, maxRows: 6 };

const build = (config: Partial<GridConfig> = {}) => {
	const onChange = vi.fn();
	const store = createGridStore(
		{ columns: COLUMNS, ...LIMITS, onChange, ...config },
		[
			{ code: 'A', order: 'H1', row: 1 },
			{ code: 'B', row: 2 },
		],
	);

	return {
		onChange,
		store,
		codes: () => store.rows().map((row) => row.cells.code),
		places: () => store.rows().map((row) => row.cells.place),
	};
};

describe(createGridStore, () => {
	test('tells who listens of each change, until it stops listening', () => {
		const { store } = build();
		const listener = vi.fn();
		const stop = store.subscribe(listener);

		store.select({ col: 0, row: 0 });

		expect(listener).toHaveBeenCalledOnce();

		// the same selection, the same preview, the same list: nothing to tell
		store.select({ col: 0, row: 0 });
		store.setPreview(null);
		store.setSuggesting(null);

		expect(listener).toHaveBeenCalledOnce();

		stop();
		store.select({ col: 1, row: 1 });

		expect(listener).toHaveBeenCalledOnce();
	});

	test('gives the same view of a row while it draws the same, and none past the last row', () => {
		const { store } = build();
		const view = store.viewOf(1);

		store.type(0, 'code', 'A2');

		expect(store.viewOf(1)).toBe(view);
		expect(store.viewOf(99)).toBeUndefined();

		store.type(1, 'code', 'B2');

		expect(store.viewOf(1)).not.toBe(view);
	});

	test('hints what a cell inherits on a row with data, and the example on the first empty row', () => {
		const { store } = build();

		expect([1, 2].map((row) => store.viewOf(row)?.hints)).toStrictEqual([
			['H1', '', ''],
			['H…', '', ''],
		]);
	});

	test('tells nothing of a selection there is not', () => {
		const { store } = build();

		expect({
			corner: store.corner(),
			head: store.headMark(),
			isMulti: store.isMulti(),
			pinned: store.pinned(),
		}).toStrictEqual({ corner: '', head: '', isMulti: false, pinned: ':' });
	});

	test('keeps the selection inside the grid, and tells its corner and its whole columns', () => {
		const { store } = build();

		store.select({ col: -4, row: -1 }, { col: 9, row: 99 });

		expect(store.range()).toStrictEqual({
			bottom: 2,
			left: 0,
			right: 2,
			top: 0,
		});
		expect({
			corner: store.corner(),
			head: store.headMark(),
			isMulti: store.isMulti(),
			pinned: store.pinned(),
		}).toStrictEqual({
			corner: '2:2',
			head: '0:2',
			isMulti: true,
			pinned: '0:2',
		});
	});

	test('confirms a cell with the form of its column, and tells once', () => {
		const { onChange, places, store } = build();

		store.type(0, 'place', 'loc01');

		expect(store.isEditing()).toBe(true);
		expect(onChange).not.toHaveBeenCalled();

		store.commit(0, 'place');
		// confirmed already: the focus leaving it again tells nothing
		store.commit(0, 'place');

		expect(places()[0]).toBe('LOC01');
		expect(onChange).toHaveBeenCalledOnce();
	});

	test('undoes a confirmed cell as one step, which can be done again', () => {
		const { places, store } = build();

		store.type(0, 'place', 'b');
		store.type(0, 'place', 'loc01');
		store.commit(0, 'place');
		store.undo();

		expect(places()[0]).toBe('');
		expect(store.canRedo()).toBe(true);

		store.redo();

		expect(places()[0]).toBe('LOC01');
	});

	test('gives its form to a cell a key confirmed untouched, and ignores a cell that is not there', () => {
		const { onChange, places, store } = build();

		store.setRows([{ code: 'A', place: 'loc02' }]);
		store.commit(0, 'place', true);

		expect(places()[0]).toBe('LOC02');
		expect(onChange).toHaveBeenCalledOnce();

		store.type(99, 'code', 'X');
		store.commit(99, 'code', true);
		store.commit(0, 'missing', true);

		expect(onChange).toHaveBeenCalledOnce();
	});

	test('has nothing to undo at first; undoing what is being typed takes it back', () => {
		const { codes, store } = build();

		expect(store.undo()).toBe(false);
		expect(store.redo()).toBe(false);

		store.type(0, 'code', 'AX');

		expect(store.canUndo()).toBe(true);
		expect(store.undo()).toBe(true);
		expect(codes()[0]).toBe('A');
	});

	test('keeps the selection inside the grid after a block wider than its columns, and after its last rows go', () => {
		const { codes, places, store } = build();

		// two cells of the block have no column: they are left out, and so is the selection
		store.pasteBlock('1\tx\ty\tz\n2\tw', 0, 1);

		expect(codes().slice(0, 2)).toStrictEqual(['1', '2']);
		expect(places().slice(0, 2)).toStrictEqual(['X', 'W']);
		expect(store.selection()).toStrictEqual({
			anchor: { col: 1, row: 0 },
			focus: { col: 2, row: 1 },
		});

		store.removeRows(1, 2);

		expect(store.rows()).toHaveLength(1);
		expect(store.selection()).toStrictEqual({
			anchor: { col: 1, row: 0 },
			focus: { col: 1, row: 0 },
		});
	});

	test('pastes a block as wide as the grid from its first column, whatever the cell', () => {
		const { codes, places, store } = build();
		const orders = () => store.rows().map((row) => row.cells.order);

		// a whole row copied, pasted with the last cell of another row active
		store.pasteBlock('H9\t7\tb', 1, 2);

		expect(orders()[1]).toBe('H9');
		expect(codes()[1]).toBe('7');
		expect(places()[1]).toBe('B');
		expect(store.selection()).toStrictEqual({
			anchor: { col: 0, row: 1 },
			focus: { col: 2, row: 1 },
		});
	});

	test('pastes several whole rows each in its columns, one with its last cells empty', () => {
		const { codes, places, store } = build();
		const orders = () => store.rows().map((row) => row.cells.order);

		store.pasteBlock('H7\t5\tc\nH6\t\t', 2, 1);

		expect(orders().slice(2, 4)).toStrictEqual(['H7', 'H6']);
		expect(codes().slice(2, 4)).toStrictEqual(['5', '']);
		expect(places().slice(2, 4)).toStrictEqual(['C', '']);
	});

	test('pastes a block narrower than the grid from the cell, as a spreadsheet does', () => {
		const { codes, places, store } = build();

		store.pasteBlock('7\tb', 0, 1);

		expect(store.rows()[0]?.cells.order).toBe('H1');
		expect(codes()[0]).toBe('7');
		expect(places()[0]).toBe('B');
		expect(store.selection()).toStrictEqual({
			anchor: { col: 1, row: 0 },
			focus: { col: 2, row: 0 },
		});
	});

	test('pastes a block up to the limit of rows, and nothing past it', () => {
		const { codes, store } = build();

		store.pasteBlock('1\n2\n3\n4\n5\n6\n7', 3, 1);

		expect(codes()).toStrictEqual(['A', 'B', '', '1', '2', '3']);

		store.pasteBlock('9', 6, 1);

		expect(codes()).toHaveLength(6);
		expect(store.room()).toBe(0);
	});

	test('takes a block pasted where no row fits as no change: nothing to undo, nobody told', () => {
		const { codes, onChange, store } = build();
		const before = codes();

		store.pasteBlock('9\n8', 6, 1);
		store.pasteBlock('9', 7, 1);

		expect(codes()).toStrictEqual(before);
		expect(store.canUndo()).toBe(false);
		expect(onChange).not.toHaveBeenCalled();
	});

	test('writes a value in the cells of a range that are there, and tells what a range has', () => {
		const { places, store } = build();

		store.setCells({ bottom: 9, left: 2, right: 2, top: 1 }, 'loc03');

		expect(places()).toStrictEqual(['', 'LOC03', 'LOC03', '']);
		expect(
			store.rangeInfo({ bottom: 9, left: 0, right: 0, top: 0 }),
		).toStrictEqual({ filledRows: 3, hasValue: true });
		expect(
			store.rangeInfo({ bottom: 3, left: 0, right: 2, top: 3 }),
		).toStrictEqual({ filledRows: 0, hasValue: false });
	});

	test('puts a text in the selection: a block from its corner, a value in each cell', () => {
		const { codes, places, store } = build();

		// nothing selected: nowhere to put it
		store.putText('X');

		expect(codes()).toStrictEqual(['A', 'B', '']);

		store.select({ col: 1, row: 0 }, { col: 1, row: 1 });
		store.putText(' X ');

		expect(codes()).toStrictEqual(['X', 'X', '']);

		store.putText('1\t2\n3\t4');

		expect(codes()).toStrictEqual(['1', '3', '']);
		expect(places()[1]).toBe('4');
	});

	test('never leaves the grid without a row, nor inserts without room', () => {
		const { codes, store } = build({ maxRows: 3 });

		store.insertRows(0, 2);
		store.duplicateRows(0, 1);
		store.addRows(5);

		expect(codes()).toStrictEqual(['A', 'B', '']);

		store.removeRows(0, 2);

		expect(codes()).toStrictEqual(['']);
		expect(store.selection()).toStrictEqual({
			anchor: { col: 0, row: 0 },
			focus: { col: 0, row: 0 },
		});
	});

	test('fills down only with a selection, and only when rows follow', () => {
		const { codes, onChange, store } = build();

		store.fillDown();
		store.select({ col: 1, row: 2 });
		store.fillDown();

		expect(onChange).not.toHaveBeenCalled();

		store.select({ col: 1, row: 0 });
		store.fillDown();

		expect(codes()).toStrictEqual(['A', 'A', '']);
		expect(store.fillTargets(0)).toStrictEqual([1]);
	});

	test('keeps what could be undone while its columns stay, whatever else it is given again', () => {
		const { store } = build();
		const lookup = { column: 'code', resolve: vi.fn(), title: 'Nombre' };

		store.type(0, 'code', 'AX');
		store.commit(0, 'code');
		store.configure({ columns: COLUMNS, ...LIMITS });
		store.configure({ columns: COLUMNS, ...LIMITS, lookup });

		expect(store.lookupColumn()).toBe('code');
		expect(store.canUndo()).toBe(true);
	});

	test('takes other columns: the cells of the ones that stay are kept, the history is not', () => {
		const { store } = build();

		store.type(0, 'code', 'AX');
		store.commit(0, 'code');
		store.select({ col: 1, row: 0 });
		store.configure({
			...LIMITS,
			columns: [
				{ key: 'code', title: 'Código' },
				{ key: 'note', title: 'Nota' },
			],
		});

		expect(store.keys()).toStrictEqual(['code', 'note']);
		expect(store.rows()[0].cells).toStrictEqual({ code: 'AX', note: '' });
		expect(store.canUndo()).toBe(false);
		expect(store.selection()).toBeNull();
	});

	test('asks no lookup when it has none', () => {
		const { store } = build();

		expect(store.watchLookup('A')).toBeUndefined();
		expect(store.viewOf(0)?.lookup).toBeUndefined();
	});

	test('says what a value is when it is given, without asking', () => {
		const resolve = vi.fn(() => Promise.resolve('x'));
		const { store } = build({
			lookup: { column: 'code', resolve, title: 'Nombre' },
		});

		store.prefillLookup('A', 'Gasa');
		store.prefillLookup('B', null);

		expect(
			[0, 1, 2].map((row) => store.viewOf(row)?.lookup?.state),
		).toStrictEqual(['found', 'missing', 'none']);
		expect(store.viewOf(0)?.lookup?.text).toBe('Gasa');
		expect(resolve).not.toHaveBeenCalled();
	});

	test('marks the rows that are wrong and counts them; the marks of rows that go, go', () => {
		const { store } = build();

		store.markErrors([
			{ message: 'Sin stock', row: 2 },
			{ message: 'No está', row: 40 },
			{ message: 'No es', source: { line: 3 } },
		]);

		expect(store.totals()).toStrictEqual({
			errors: 1,
			filled: 2,
			total: 3,
		});
		expect(store.totals()).toBe(store.totals());

		store.removeRows(1, 1);

		expect(store.totals().errors).toBe(0);
	});

	test('keeps the suggestions open while it marks: only a change of several rows closes them', () => {
		const { store } = build();
		const suggesting = {
			listId: 'list',
			active: 'list-0',
			key: 'code' as const,
			row: 0,
		};

		store.setSuggesting(suggesting);

		const before = store.bulk();

		store.markErrors([{ message: 'Sin stock', row: 2 }]);
		store.markErrors([]);

		expect(store.bulk()).toBe(before);
		expect(store.viewOf(0)?.suggesting).toStrictEqual(suggesting);

		store.setRows([{ code: 'A1' }]);

		expect(store.bulk()).toBeGreaterThan(before);
		expect(store.viewOf(0)?.suggesting).toBeUndefined();
	});

	test('marks many rows by where they came from: the first one each error names, by the keys it gives', () => {
		const TOTAL = 2000;
		let reads = 0;
		// two sheets of 1000 lines: a line alone names the one of the first sheet
		const sources = Array.from({ length: TOTAL }, (_, index) => ({
			sheet: index < TOTAL / 2 ? 'P1' : 'P2',
			get line() {
				reads += 1;

				return (index % (TOTAL / 2)) + 1;
			},
		}));
		const store = createGridStore(
			{ columns: COLUMNS, emptyRows: 0, maxRows: TOTAL + 10 },
			[
				...sources.map((source, index) => ({
					code: `C${index}`,
					source,
				})),
				// a row with no sheet, and one typed in the grid: no source at all
				{ code: 'last', source: { line: 5000 } },
				{ code: 'typed' },
			],
		);
		const marked = () =>
			store
				.rows()
				.flatMap((row, index) =>
					store.viewOf(index)?.error
						? [`${row.cells.code}: ${store.viewOf(index)?.error}`]
						: [],
				);

		store.markErrors(
			sources.map(({ sheet }, index) => ({
				message: `E${index}`,
				// as a text: a server sends back what it read
				source: { line: String((index % (TOTAL / 2)) + 1), sheet },
			})),
		);

		expect(marked()).toStrictEqual(
			sources.map((_, index) => `C${index}: E${index}`),
		);
		// each row is read once for the index, not once per error
		expect(reads).toBeLessThanOrEqual(TOTAL * 2);

		store.markErrors([
			{ message: 'by line', source: { line: 7 } },
			{ message: 'by sheet', source: { sheet: 'P2' } },
			{ message: 'no sheet', source: { line: 5000, sheet: '' } },
			{ message: 'nowhere', source: { line: 7, sheet: 'P9' } },
			{ message: 'unknown key', source: { page: 1 } },
			// the last error of a row is the one it keeps
			{ message: 'by both', source: { line: 7, sheet: 'P1' } },
			{ message: 'by row', row: 3 },
		]);

		expect(marked()).toStrictEqual([
			'C2: by row',
			'C6: by both',
			'C1000: by sheet',
			'last: no sheet',
		]);
	});

	test('reads a key an error sends empty (null, undefined) as the row reads one it lacks', () => {
		const store = createGridStore(
			{ columns: COLUMNS, emptyRows: 0, maxRows: 10 },
			[
				{ code: 'first', source: { line: 2, sheet: 'P1' } },
				{ code: 'no sheet', source: { line: 3 } },
				{ code: 'no line', source: { sheet: 'P2' } },
			],
		);

		store.markErrors([
			// as a server's JSON sends them: a key it has no value for is null
			{ message: 'null sheet', source: { line: 3, sheet: null } },
			{
				message: 'undefined line',
				source: { line: undefined, sheet: 'P2' },
			},
		]);

		expect(store.viewOf(0)?.error).toBeUndefined();
		expect(store.viewOf(1)?.error).toBe('null sheet');
		expect(store.viewOf(2)?.error).toBe('undefined line');
	});
});
