import {
	act,
	cleanup,
	fireEvent,
	screen,
	within,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { mockPopover } from '../../__mocks__/popover.mock.ts';
import { dismissToast } from '../toast/toast.store.ts';
import {
	COLUMNS,
	type Key,
	paste,
	press,
	renderGrid,
	settle,
} from './editable-grid.fixture.tsx';
import {
	type EditableGridProps,
	type EditableGridSuggest,
	type EditableGridSuggestion,
} from './EditableGrid.tsx';

type Search = EditableGridSuggest<Key>['search'];

const ITEMS: readonly EditableGridSuggestion[] = [
	{
		detail: 'GASA CURACION',
		label: '200326',
		lookup: 'GASA CURACION',
		value: '200326',
	},
	{ detail: 'GASA DE OJO', label: '200327', value: '200327' },
	{
		badge: { text: 'Kit' },
		detail: '6 materiales',
		label: 'KIT BASICO',
		value: 'KIT BASICO',
	},
];

const EXPANDED = 'aria-expanded';
const LIST = 'listbox';

const build = (
	suggest: Partial<EditableGridSuggest<Key>> = {},
	props: Partial<EditableGridProps<Key>> = {},
) => {
	const search = vi.fn<Search>(() => Promise.resolve(ITEMS));
	const onPick = vi.fn();
	const view = renderGrid({
		emptyRows: 3,
		columns: COLUMNS.map((column) =>
			column.key === 'code'
				? {
						...column,
						suggest: { delay: 200, onPick, search, ...suggest },
					}
				: column,
		),
		lookup: {
			column: 'code',
			title: 'Descripción',
			resolve: () => Promise.resolve('DESDE EL SERVIDOR'),
		},
		...props,
	});

	return { ...view, onPick, search: suggest.search ?? search };
};

const typeIn = (input: HTMLInputElement, text: string) => {
	act(() => {
		input.focus();
	});
	fireEvent.input(input, { target: { value: text } });
};

const wait = async (ms = 200) => {
	await act(async () => {
		await vi.advanceTimersByTimeAsync(ms);
	});
	await settle();
};

/** The suggestions of the list that is open (the options of a select are not these). */
const suggestions = () => {
	const list = screen.queryByRole('listbox', { name: 'Sugerencias' });

	return list ? within(list).getAllByRole('option') : [];
};

const options = () => suggestions().map((option) => option.textContent);

inChile();

describe('EditableGrid suggestions', () => {
	// hooks
	beforeEach(() => {
		mockPopover();
		vi.useFakeTimers();
	});

	afterEach(() => {
		cleanup();
		dismissToast();
		vi.useRealTimers();
	});

	// tests
	test('keeps the search and the list when the rows are marked meanwhile', async () => {
		const search = vi.fn<Search>(
			() =>
				new Promise((resolve) => {
					setTimeout(() => resolve(ITEMS), 300);
				}),
		);
		const { grid, cell } = build({ search });
		const code = cell(1, 'Código');
		const mark = () => {
			act(() => {
				grid.markErrors([{ message: 'Falta la cantidad', row: 1 }]);
			});
		};

		typeIn(code, '2003');
		await wait(100);
		// while the typing rests, while the search is under way, and with the list open
		mark();
		await wait(200);
		mark();
		await wait(300);

		expect(search).toHaveBeenCalledOnce();
		expect(options()).toHaveLength(ITEMS.length);

		mark();

		expect(options()).toHaveLength(ITEMS.length);
		expect(code).toHaveAttribute(EXPANDED, 'true');
	});

	test('asks once the typing stops, for the text the cell has by then', async () => {
		const { cell, search } = build();
		const code = cell(1, 'Código');

		expect(code).toHaveRole('combobox');
		expect(code).toHaveAttribute(EXPANDED, 'false');

		typeIn(code, '20');
		typeIn(code, '2003');
		await wait(100);

		expect(search).not.toHaveBeenCalled();

		await wait(200);

		expect(search).toHaveBeenCalledExactlyOnceWith(
			'2003',
			expect.anything(),
		);
	});

	test('shows what it found in a list under the cell, as a combobox', async () => {
		const { cell } = build();
		const code = cell(1, 'Código');

		typeIn(code, '2003');
		await wait();

		expect(options()).toStrictEqual([
			'200326GASA CURACION',
			'200327GASA DE OJO',
			'KIT BASICO6 materialesKit',
		]);
		expect(code).toHaveAttribute(EXPANDED, 'true');
		expect(code).toHaveAttribute(
			'aria-controls',
			screen.getByRole('listbox', { name: 'Sugerencias' }).id,
		);
		expect(code).toHaveAttribute(
			'aria-activedescendant',
			expect.stringMatching(/-0$/u),
		);
		expect(screen.getByText('3 sugerencias')).toBeInTheDocument();
	});

	test('waits for enough characters, and says when nothing was found', async () => {
		const { cell, search } = build({
			minLength: 3,
			search: vi.fn<Search>(() => Promise.resolve([])),
		});
		const code = cell(1, 'Código');

		typeIn(code, 'ab');
		await wait();

		expect(search).not.toHaveBeenCalled();

		typeIn(code, 'abc');
		await wait();

		expect(search).toHaveBeenCalledOnce();
		expect(screen.queryByRole(LIST)).not.toBeInTheDocument();
		expect(screen.getByText('Sin sugerencias')).toBeInTheDocument();
	});

	test('walks with the arrows and takes the option with Enter, as a confirmed edit', async () => {
		const onRowsChange = vi.fn();
		const { grid, cell, onPick } = build({}, { onRowsChange });
		const code = cell(1, 'Código');

		typeIn(code, 'ga');
		await wait();
		press(code, 'ArrowDown');
		press(code, 'ArrowDown');
		press(code, 'ArrowUp');

		expect(
			suggestions().find(
				(option) => option.getAttribute('aria-selected') === 'true',
			),
		).toHaveTextContent('200327');

		press(code, 'Enter');

		expect(code).toHaveValue('200327');
		expect(grid.getRows()[0].code).toBe('200327');
		expect(onPick).toHaveBeenCalledWith(ITEMS[1]);
		expect(onRowsChange).toHaveBeenCalledOnce();
	});

	test('closes its list once an option is taken, and undoes it as one step', async () => {
		const { grid, cell } = build();
		const code = cell(1, 'Código');

		typeIn(code, 'ga');
		await wait();
		press(code, 'Enter');

		expect(screen.queryByRole(LIST)).not.toBeInTheDocument();

		press(code, 'z', { ctrlKey: true });

		expect(grid.getRows()).toStrictEqual([]);
	});

	test('takes an option with a press, and says what describes it at once', async () => {
		const { cell, lookup } = build();
		const code = cell(1, 'Código');

		typeIn(code, 'gasa');
		await wait();
		fireEvent.mouseDown(suggestions()[0]);

		expect(code).toHaveValue('200326');
		expect(lookup(1)).toHaveTextContent('GASA CURACION');
	});

	test('closes with Escape and when the cell is left, keeping what was typed', async () => {
		const { cell } = build();
		const code = cell(1, 'Código');

		typeIn(code, 'kit');
		await wait();
		press(code, 'Escape');

		expect(screen.queryByRole(LIST)).not.toBeInTheDocument();
		expect(code).toHaveValue('kit');

		typeIn(code, 'kit b');
		await wait();
		fireEvent.blur(code);

		expect(screen.queryByRole(LIST)).not.toBeInTheDocument();
	});

	test('takes an option with Tab only after the arrows', async () => {
		const { cell } = build();
		const code = cell(1, 'Código');

		// Tab without the arrows keeps what was typed
		typeIn(code, 'kit ba');
		await wait();
		press(code, 'Tab');

		expect(code).toHaveValue('kit ba');
		expect(screen.queryByRole(LIST)).not.toBeInTheDocument();

		// Tab after the arrows takes the option they chose
		typeIn(code, 'kit bas');
		await wait();
		press(code, 'ArrowUp');
		press(code, 'Tab');

		expect(code).toHaveValue('KIT BASICO');
	});

	test('keeps the answers it had, and a late answer never replaces a newer one', async () => {
		const late = Promise.withResolvers<EditableGridSuggestion[]>();
		const search = vi.fn<Search>((text) =>
			text === 'slow'
				? late.promise
				: Promise.resolve([{ value: text.toUpperCase() }]),
		);
		const { cell } = build({ search });
		const code = cell(1, 'Código');

		typeIn(code, 'slow');
		await wait();
		typeIn(code, 'new');
		await wait();
		late.resolve([{ value: 'OLD' }]);
		await settle();

		expect(options()).toStrictEqual(['NEW']);

		typeIn(code, 'ne');
		await wait();
		typeIn(code, 'new');
		await wait();

		expect(
			search.mock.calls.filter(([text]) => text === 'new'),
		).toHaveLength(1);
	});

	test('shows no list when the search fails, or when the cell was left meanwhile', async () => {
		const search = vi
			.fn<Search>()
			.mockRejectedValueOnce(new Error('Sin conexión'))
			.mockResolvedValue(ITEMS);
		const { cell } = build({ search });
		const code = cell(1, 'Código');

		typeIn(code, 'gasa');
		await wait();

		expect(screen.queryByRole(LIST)).not.toBeInTheDocument();

		typeIn(code, 'gas');
		act(() => {
			cell(1, 'Cantidad').focus();
		});
		await wait();

		expect(screen.queryByRole(LIST)).not.toBeInTheDocument();
	});

	test('asks every time with cache false: a search that ranks by what was picked', async () => {
		const search = vi.fn<Search>((text) =>
			Promise.resolve([{ value: text.toUpperCase() }]),
		);
		const { cell } = build({ cache: false, search });
		const code = cell(1, 'Código');

		typeIn(code, 'ab');
		await wait();
		typeIn(code, 'a');
		typeIn(code, 'ab');
		await wait();

		expect(
			search.mock.calls.filter(([text]) => text === 'ab'),
		).toHaveLength(2);
	});

	test('never suggests while pasting, and a paste closes the list', async () => {
		const { cell, search } = build();
		const code = cell(1, 'Código');

		act(() => {
			code.focus();
		});
		paste(code, '200326\t1\n200327\t2');
		await wait(400);

		expect(search).not.toHaveBeenCalled();
		expect(screen.queryByRole(LIST)).not.toBeInTheDocument();

		typeIn(cell(3, 'Código'), 'gasa');
		await wait();

		expect(screen.getByRole(LIST)).toBeInTheDocument();

		paste(cell(3, 'Código'), 'A\t1\nB\t2');

		expect(screen.queryByRole(LIST)).not.toBeInTheDocument();
	});

	test('gives the search the row of the cell, and a signal that aborts when the person types on', async () => {
		const signals: AbortSignal[] = [];
		const search = vi.fn<Search>((_, { signal }) => {
			signals.push(signal);

			return Promise.withResolvers<EditableGridSuggestion[]>().promise;
		});
		const { cell } = build({ search });
		const code = cell(1, 'Código');

		typeIn(cell(1, 'Cantidad'), '4');
		typeIn(code, 'ga');
		await wait();

		expect(search.mock.calls[0][1].row).toMatchObject({ quantity: '4' });
		expect(signals[0].aborted).toBe(false);

		typeIn(code, 'gas');

		expect(signals[0].aborted).toBe(true);
	});

	test('moves its one mark with the pointer, which does not make Tab take it', async () => {
		const { cell, onPick } = build();
		const code = cell(1, 'Código');

		typeIn(code, '2003');
		await wait();
		fireEvent.pointerMove(suggestions()[1]);

		expect(code).toHaveAttribute(
			'aria-activedescendant',
			expect.stringMatching(/-1$/u),
		);
		expect(screen.getByRole(LIST)).toHaveAttribute('data-pointed');

		press(code, 'Tab');

		expect(onPick).not.toHaveBeenCalled();
		expect(code).toHaveValue('2003');
	});

	test('forgets the option of the arrows once the pointer moves the mark', async () => {
		const { cell, onPick } = build();
		const code = cell(1, 'Código');

		typeIn(code, '2003');
		await wait();
		press(code, 'ArrowDown');
		fireEvent.pointerMove(suggestions()[2]);
		press(code, 'Tab');

		expect(onPick).not.toHaveBeenCalled();
		expect(code).toHaveValue('2003');
	});

	test('takes with Tab the option of the arrows walked after the pointer', async () => {
		const { cell, onPick } = build();
		const code = cell(1, 'Código');

		typeIn(code, '2003');
		await wait();
		fireEvent.pointerMove(suggestions()[0]);
		press(code, 'ArrowDown');
		press(code, 'Tab');

		expect(onPick).toHaveBeenCalledWith(ITEMS[1]);
	});
});
