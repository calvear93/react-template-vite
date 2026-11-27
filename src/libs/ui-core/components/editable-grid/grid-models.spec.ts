import { describe, expect, test, vi } from 'vitest';
import {
	inheritedValues,
	isSameSource,
	placeRows,
	readRows,
	toGridColumns,
	toGridRow,
} from './editable-grid.model.ts';
import { blockText, isBlock, parseBlock } from './grid-clipboard.model.ts';
import { createHistory } from './grid-history.model.ts';
import { createLookups, LOOKUP_FAILED } from './grid-lookup.model.ts';

const KEYS = ['code', 'place'];
const COLUMNS = toGridColumns([
	{ inherit: true, key: 'place', title: 'Local' },
	{ key: 'code', title: 'Código' },
]);

let lastId = 0;

const make = (
	cells?: Record<string, string>,
	source?: Readonly<Record<string, number | string>>,
) => toGridRow(++lastId, cells ?? { code: '', place: '' }, source);

const settle = async () => {
	for (let turn = 0; turn < 6; turn++) await Promise.resolve();
};

describe('editable-grid.model', () => {
	test('reads the options of a column as pairs of value and label', () => {
		const [column] = toGridColumns([
			{
				key: 'place',
				title: 'Local',
				options: [
					'A',
					{ value: 'B' },
					{ label: 'Bodega C', value: 'C' },
				],
			},
		]);

		expect(column.options).toStrictEqual([
			{ label: 'A', value: 'A' },
			{ label: 'B', value: 'B' },
			{ label: 'Bodega C', value: 'C' },
		]);
	});

	test('knows a row of blanks is empty', () => {
		expect(make({ code: '  ', place: '' }).isEmpty).toBe(true);
		expect(make({ code: ' 1', place: '' }).isEmpty).toBe(false);
	});

	test('puts each row in its grid row, and after them the ones that have none', () => {
		const rows = placeRows(
			[
				{ code: 'B', row: 3 },
				{ code: 'S', source: { line: 9 } },
				{ code: 'A', place: null, row: 1 },
				// its place is taken, it has none, it is past the limit, it is no number
				{ code: 'X', row: 3 },
				{ code: 'Y' },
				{ code: 'Z', row: 50 },
				{ code: 'W', row: 1.5 },
			],
			KEYS,
			10,
			make,
		);

		expect(rows.map((row) => row.cells.code)).toStrictEqual([
			'A',
			'',
			'B',
			'S',
			'X',
			'Y',
			'Z',
			'W',
		]);
		expect(rows[0].cells.place).toBe('');
		expect(rows[3].source).toStrictEqual({ line: 9 });
	});

	test('tells the source of a row from another by the keys an error gives', () => {
		expect(isSameSource({ line: 8, sheet: 'P1' }, { line: '8' })).toBe(
			true,
		);
		expect(isSameSource({ line: 8, sheet: 'P1' }, { line: 9 })).toBe(false);
		expect(isSameSource(undefined, { line: 8 })).toBe(false);
	});

	test('inherits from the typed row above, never into or from a row with a source', () => {
		const rows = [
			make({ code: '1', place: 'A' }),
			make({ code: '2', place: '' }),
			make({ code: '3', place: 'S' }, { line: 4 }),
			make({ code: '4', place: '' }, { line: 5 }),
			make({ code: '5', place: '' }),
			make(),
		];

		expect(
			inheritedValues(rows, COLUMNS, { place: 'D' }).get('place'),
		).toStrictEqual(['D', 'A', '', '', 'A', 'A']);
		expect(inheritedValues(rows, COLUMNS, {}).get('code')).toBeUndefined();
		expect(
			readRows(rows, COLUMNS, {}).map(({ gridRow, place }) => [
				gridRow,
				place,
			]),
		).toStrictEqual([
			[1, 'A'],
			[2, 'A'],
			[3, 'S'],
			[4, ''],
			[5, 'A'],
		]);
	});
});

describe('grid-clipboard.model', () => {
	test('tells a block from a single value', () => {
		expect(isBlock('200326')).toBe(false);
		expect(isBlock('200326\r\n')).toBe(false);
		expect(isBlock('a\tb')).toBe(true);
		expect(isBlock('a\nb')).toBe(true);
	});

	test('reads the rows of a block, trimmed, up to a limit', () => {
		expect(parseBlock(' a \t1\r\nb\t2\t x\r\n', 10)).toStrictEqual({
			width: 3,
			rows: [
				['a', '1'],
				['b', '2', 'x'],
			],
		});
		expect(parseBlock('a\nb\nc', 2).rows).toHaveLength(2);
		expect(parseBlock('a\nb', -1).rows).toHaveLength(0);
	});

	test('writes a range as a block, without the empty rows at its end', () => {
		const rows = [
			make({ code: '1', place: 'A' }),
			make({ code: '2', place: '' }),
			make(),
			make(),
		];

		expect(
			blockText(rows, KEYS, { bottom: 3, left: 0, right: 1, top: 0 }),
		).toBe('1\tA\n2\t');
		expect(
			blockText(rows, KEYS, { bottom: 9, left: 0, right: 0, top: 2 }),
		).toBe('');
	});
});

describe(createHistory, () => {
	test('has nothing to go back to at first', () => {
		const history = createHistory<string>(10);

		expect(history.canUndo()).toBe(false);
		expect(history.travel('undo', () => 'now')).toBeUndefined();
	});

	test('goes back and forth through what it was told to remember', () => {
		const history = createHistory<string>(10);

		history.remember('a');
		history.remember('b');

		expect(history.travel('undo', () => 'c')).toBe('b');
		expect(history.canRedo()).toBe(true);
		expect(history.travel('redo', () => 'b')).toBe('c');

		// a new change leaves nothing to redo
		history.travel('undo', () => 'c');
		history.remember('d');

		expect(history.canRedo()).toBe(false);
	});

	test('keeps a text being typed as one step, the grid of before its first character', () => {
		const history = createHistory<string>(10);

		history.startEdit('before');
		history.startEdit('after the first key');

		expect(history.isEditing()).toBe(true);
		expect(history.canUndo()).toBe(true);

		history.commitEdit();
		history.commitEdit();

		expect(history.isEditing()).toBe(false);
		expect(history.travel('undo', () => 'now')).toBe('before');
		expect(history.canUndo()).toBe(false);
	});

	test('drops its oldest steps past its limit, and forgets them all when told', () => {
		const history = createHistory<number>(2);

		history.remember(1);
		history.remember(2);
		history.remember(3);

		expect(history.travel('undo', () => 4)).toBe(3);
		expect(history.travel('undo', () => 3)).toBe(2);
		expect(history.travel('undo', () => 2)).toBeUndefined();

		history.startEdit(9);
		history.forget();

		expect(history.canUndo()).toBe(false);
		expect(history.canRedo()).toBe(false);
	});
});

describe(createLookups, () => {
	test('asks a value once while a cell shows it, and tells when it is known', async () => {
		const onChange = vi.fn();
		const lookups = createLookups(onChange);
		const ask = vi.fn((value: string) => Promise.resolve(`M${value}`));
		const stop = lookups.watch('1', { resolve: ask });

		lookups.watch('1', { resolve: ask });

		// asked, not answered yet
		expect([lookups.has('1'), lookups.read('1')]).toStrictEqual([
			true,
			undefined,
		]);

		await settle();

		expect(ask).toHaveBeenCalledOnce();
		expect(lookups.read('1')).toBe('M1');
		expect(onChange).toHaveBeenCalledOnce();
		expect(lookups.version()).toBe(1);

		stop();
	});

	test('says nothing has a value, or that it failed; what failed is asked again', async () => {
		const lookups = createLookups(vi.fn());
		const resolve = vi
			.fn<(value: string) => Promise<string | undefined>>()
			.mockResolvedValueOnce(undefined)
			.mockRejectedValueOnce(new Error('down'))
			.mockResolvedValue('Sutura');

		lookups.watch('none', { resolve });
		lookups.watch('bad', { resolve });
		await settle();

		expect(lookups.read('none')).toBeNull();
		expect(lookups.read('bad')).toBe(LOOKUP_FAILED);

		// only what failed, and only the one named
		lookups.retry('none');
		lookups.retry('other');

		expect(lookups.has('none')).toBe(true);

		lookups.retry();

		expect(lookups.has('bad')).toBe(false);

		lookups.watch('bad', { resolve });
		await settle();

		expect(lookups.read('bad')).toBe('Sutura');
	});

	test('takes a value that is known without asking', () => {
		const onChange = vi.fn();
		const lookups = createLookups(onChange);
		const resolve = vi.fn(() => Promise.resolve('x'));

		lookups.set('1', 'Gasa');
		lookups.watch('1', { resolve });

		expect(lookups.read('1')).toBe('Gasa');
		expect(resolve).not.toHaveBeenCalled();
		expect(onChange).toHaveBeenCalledOnce();
	});

	test('keeps what it was told of a value while its lookup was still asked', async () => {
		const onChange = vi.fn();
		const lookups = createLookups(onChange);
		const late = Promise.withResolvers<string>();
		const down = Promise.withResolvers<string>();
		const resolve = vi
			.fn<(value: string) => Promise<string>>()
			.mockReturnValueOnce(late.promise)
			.mockReturnValueOnce(down.promise);

		lookups.watch('1', { resolve });
		lookups.watch('2', { resolve });
		lookups.set('1', 'Gasa');
		lookups.set('2', null);
		late.resolve('Otra');
		down.reject(new Error('down'));
		await settle();

		// a late answer, or a late failure, never replaces it
		expect(lookups.read('1')).toBe('Gasa');
		expect(lookups.read('2')).toBeNull();
		expect(onChange).toHaveBeenCalledTimes(2);
	});

	test('asks no value it was told while it waited its turn', async () => {
		const first = Promise.withResolvers<string>();
		const lookups = createLookups(vi.fn());
		const resolve = vi.fn(() => first.promise);
		const source = { concurrency: 1, resolve };

		lookups.watch('1', source);
		lookups.watch('2', source);
		lookups.set('2', 'Venda');
		first.resolve('Gasa');
		await settle();

		expect(resolve).toHaveBeenCalledOnce();
		expect(lookups.read('2')).toBe('Venda');
	});

	test('asks a few at a time, and skips a value no cell shows any more', async () => {
		const answers: (() => void)[] = [];
		const lookups = createLookups(vi.fn());
		const ask = vi.fn(
			(value: string) =>
				new Promise<string>((resolve) => {
					answers.push(() => {
						resolve(value);
					});
				}),
		);
		const source = { concurrency: 1, resolve: ask };
		const stops = ['1', '2', '3'].map((value) =>
			lookups.watch(value, source),
		);

		await settle();

		expect(ask).toHaveBeenCalledOnce();

		// the cell of 2 left the page while it waited; the one of 3 stays
		stops[1]();
		answers.shift()?.();
		await settle();

		expect(lookups.has('2')).toBe(false);
		expect(ask).toHaveBeenLastCalledWith('3');

		answers.shift()?.();
		await settle();

		expect(lookups.read('3')).toBe('3');

		for (const stop of stops) stop();
	});

	test('tells nothing once the grid left the page, and skips what waited', async () => {
		const onChange = vi.fn();
		const lookups = createLookups(onChange);
		const late = Promise.withResolvers<string>();
		const resolve = vi.fn(() => late.promise);

		lookups.watch('1', { concurrency: 1, resolve });
		lookups.watch('2', { concurrency: 1, resolve });
		await settle();
		lookups.disconnect();
		late.resolve('late');
		await settle();

		expect(onChange).not.toHaveBeenCalled();
		expect(resolve).toHaveBeenCalledOnce();
		expect(lookups.has('2')).toBe(false);

		lookups.connect();
		lookups.watch('2', { concurrency: 1, resolve });
		await settle();

		expect(resolve).toHaveBeenCalledTimes(2);
	});
});
