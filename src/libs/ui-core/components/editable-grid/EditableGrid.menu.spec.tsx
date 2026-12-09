import {
	cleanup,
	fireEvent,
	screen,
	waitFor,
	within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { mockPopover } from '../../__mocks__/popover.mock.ts';
import { dismissToast } from '../toast/toast.store.ts';
import {
	focus,
	type Key,
	press,
	renderGrid,
	settle,
} from './editable-grid.fixture.tsx';
import { type EditableGridInputRow } from './EditableGrid.tsx';

const ROWS: readonly EditableGridInputRow<Key>[] = [
	{ code: '200326', order: 'H1', quantity: '2', row: 1 },
	{ code: '200036', quantity: '1', row: 2 },
	{ code: '200097', row: 3 },
];

const INSERT_ABOVE = 'Insertar fila arriba';
const DUPLICATE = 'Duplicar fila';

const rightClick = (target: HTMLElement) =>
	!fireEvent.contextMenu(target, { clientX: 40, clientY: 60 });

const items = () =>
	screen.getAllByRole('menuitem').map((item) => item.textContent);

const item = (label: string) =>
	screen
		.getAllByRole('menuitem')
		.find((entry) => entry.textContent.startsWith(label)) as HTMLElement;

const choose = (label: string) => {
	fireEvent.click(item(label));
};

inChile();

describe('EditableGrid menu', () => {
	const clipboard = {
		readText: vi.fn<() => Promise<string>>(),
		writeText: vi.fn<(text: string) => Promise<void>>(),
	};

	const filled = (onRowsChange?: () => void) => {
		const view = renderGrid({
			defaultRows: ROWS,
			emptyRows: 4,
			onRowsChange,
		});

		return {
			...view,
			number: (row: number) =>
				within(view.row(row) as HTMLElement).getByRole('rowheader'),
		};
	};

	// hooks
	beforeEach(() => {
		mockPopover();
		clipboard.readText.mockReset().mockResolvedValue('');
		clipboard.writeText.mockReset().mockResolvedValue();
		Object.defineProperty(navigator, 'clipboard', {
			configurable: true,
			value: clipboard,
		});
	});

	afterEach(() => {
		cleanup();
		dismissToast();
		Reflect.deleteProperty(navigator, 'clipboard');
	});

	// tests
	test('opens the menu of the row from its number, with the actions of a row only', () => {
		const { number } = filled();

		expect(rightClick(number(2))).toBe(true);
		expect(
			screen.getByRole('menu', { name: 'Acciones de la fila 2' }),
		).toBeInTheDocument();
		expect(items()).toStrictEqual([
			'DeshacerCtrl+Z',
			'RehacerCtrl+Y',
			INSERT_ABOVE,
			'Insertar fila abajo',
			DUPLICATE,
			'Vaciar fila',
			'Copiar fila',
			'Quitar fila',
		]);
		// nothing to undo yet
		expect(item('Deshacer')).toHaveAttribute('aria-disabled', 'true');
		expect(item(INSERT_ABOVE)).toHaveFocus();
	});

	test('opens its own menu on a cell, the actions of the cell first', () => {
		const { cell } = filled();

		expect(rightClick(cell(1, 'Código'))).toBe(true);
		expect(items().slice(2, 5)).toStrictEqual([
			'CortarCtrl+X',
			'CopiarCtrl+C',
			'PegarCtrl+V',
		]);
		expect(items()).toContain('Rellenar hacia abajoCtrl+D');
		expect(items()).toContain('Vaciar celda');
	});

	test('draws its shortcuts with ⌘ on a Mac', () => {
		const agent = vi
			.spyOn(navigator, 'userAgent', 'get')
			.mockReturnValue('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)');
		const { cell } = filled();

		rightClick(cell(1, 'Código'));

		expect(items().slice(0, 5)).toStrictEqual([
			'Deshacer⌘Z',
			'Rehacer⌘Y',
			'Cortar⌘X',
			'Copiar⌘C',
			'Pegar⌘V',
		]);

		agent.mockRestore();
	});

	test('opens its menu from a cell with Shift+F10 and with the Menu key', () => {
		const { cell } = filled();

		focus(cell(2, 'Código'));

		expect(press(cell(2, 'Código'), 'F10', { shiftKey: true })).toBe(true);
		expect(screen.getByRole('menu')).toBeInTheDocument();

		press(cell(3, 'Código'), 'ContextMenu');

		expect(
			screen.getByRole('menu', { name: 'Acciones de la fila 3' }),
		).toBeInTheDocument();
	});

	test('says so when the browser denies the paste of its menu, and gives the focus back to the cell', async () => {
		clipboard.readText.mockRejectedValue(new Error('NotAllowedError'));

		const { grid, cell } = filled();

		focus(cell(2, 'Código'));
		press(cell(2, 'Código'), 'F10', { shiftKey: true });
		choose('Pegar');
		await settle();

		expect(clipboard.readText).toHaveBeenCalledOnce();
		expect(screen.getByText(/use Ctrl\+V/u)).toBeInTheDocument();
		expect(grid.getRows()[1].code).toBe('200036');
		expect(screen.queryByRole('menu')).not.toBeInTheDocument();
		expect(cell(2, 'Código')).toHaveFocus();
	});

	test('moves between its actions with the arrows, and Escape closes it and gives the focus back', async () => {
		const { cell } = filled();

		focus(cell(1, 'Código'));
		rightClick(cell(1, 'Código'));

		expect(item('Cortar')).toHaveFocus();

		await userEvent.keyboard('{ArrowDown}');

		expect(item('Copiar')).toHaveFocus();

		await userEvent.keyboard('{Escape}');

		expect(screen.queryByRole('menu')).not.toBeInTheDocument();
		expect(cell(1, 'Código')).toHaveFocus();
	});

	test('closes with Tab and with a press outside', async () => {
		const { cell } = filled();

		focus(cell(1, 'Código'));
		rightClick(cell(1, 'Código'));
		await userEvent.keyboard('{Tab}');

		expect(screen.queryByRole('menu')).not.toBeInTheDocument();

		rightClick(cell(1, 'Código'));
		fireEvent.pointerDown(document.body);

		expect(screen.queryByRole('menu')).not.toBeInTheDocument();
	});

	test('closes when the page scrolls or the window changes its size', () => {
		const { cell } = filled();

		rightClick(cell(1, 'Código'));
		fireEvent.scroll(document);

		expect(screen.queryByRole('menu')).not.toBeInTheDocument();

		rightClick(cell(1, 'Código'));
		// its own scroll is not the page's
		fireEvent.scroll(screen.getByRole('menu'));

		expect(screen.getByRole('menu')).toBeInTheDocument();

		fireEvent(window, new Event('resize'));

		expect(screen.queryByRole('menu')).not.toBeInTheDocument();
	});

	test('pastes a block from the menu as Ctrl+V does, adding the rows it needs', async () => {
		clipboard.readText.mockResolvedValue(
			'900001\t5\n900002\t6\n900003\t7\n',
		);

		const onRowsChange = vi.fn();
		const { grid, cell } = filled(onRowsChange);

		rightClick(cell(3, 'Código'));
		choose('Pegar');
		await settle();

		expect(
			grid.getRows().map((row) => [row.code, row.quantity]),
		).toStrictEqual([
			['200326', '2'],
			['200036', '1'],
			['900001', '5'],
			['900002', '6'],
			['900003', '7'],
		]);
		expect(onRowsChange).toHaveBeenCalledOnce();
	});

	test('copies and cuts a cell, and copies a row for a spreadsheet', async () => {
		const { cell, number } = filled();

		rightClick(cell(1, 'Código'));
		choose('Copiar');
		await settle();

		expect(clipboard.writeText).toHaveBeenLastCalledWith('200326');
		expect(screen.getByText('Copiado')).toBeInTheDocument();

		rightClick(cell(1, 'Cantidad'));
		choose('Cortar');
		await settle();

		expect(clipboard.writeText).toHaveBeenLastCalledWith('2');
		expect(cell(1, 'Cantidad')).toHaveValue('');

		rightClick(number(2));
		choose('Copiar fila');
		await settle();

		expect(clipboard.writeText).toHaveBeenLastCalledWith('\t200036\t1\t');
	});

	test('keeps the cells when the browser refuses to copy them', async () => {
		clipboard.writeText.mockRejectedValue(new Error('NotAllowedError'));

		const { cell } = filled();

		rightClick(cell(1, 'Cantidad'));
		choose('Cortar');
		await settle();

		expect(cell(1, 'Cantidad')).toHaveValue('2');
		expect(screen.getByText(/use Ctrl\+C/u)).toBeInTheDocument();
	});

	test('inserts and duplicates rows; a duplicate inherits as a typed row', () => {
		const { grid, number, row } = filled();

		rightClick(number(2));
		choose(INSERT_ABOVE);

		expect(row(2)).toHaveAttribute('data-empty');
		expect(grid.getRows().map(({ gridRow }) => gridRow)).toStrictEqual([
			1, 3, 4,
		]);

		rightClick(number(3));
		choose(DUPLICATE);

		expect(grid.getRows().map(({ code }) => code)).toStrictEqual([
			'200326',
			'200036',
			'200036',
			'200097',
		]);
		// inherited from the typed row above, as the original
		expect(grid.getRows()[2].order).toBe('H1');
	});

	test('empties and removes rows, each told as a change', () => {
		const onRowsChange = vi.fn();
		const { grid, number } = filled(onRowsChange);

		rightClick(number(1));
		choose('Vaciar fila');

		expect(grid.getRows()[0].code).toBe('200036');

		rightClick(number(3));
		choose('Quitar fila');

		expect(grid.getRows().map(({ code }) => code)).toStrictEqual([
			'200036',
		]);
		expect(onRowsChange).toHaveBeenCalledTimes(2);
	});

	test('undoes and redoes from the menu', () => {
		const { grid, number } = filled();

		rightClick(number(1));
		choose('Vaciar fila');
		rightClick(number(1));
		choose('Deshacer');

		expect(grid.getRows()[0].code).toBe('200326');

		rightClick(number(1));
		choose('Rehacer');

		expect(grid.getRows()[0].code).toBe('200036');
	});

	test('removes several rows with data only once confirmed', async () => {
		const { grid, cell } = filled();

		focus(cell(1, 'Código'));
		fireEvent.mouseDown(cell(2, 'Código'), { shiftKey: true });
		rightClick(cell(2, 'Código'));
		choose('Quitar 2 filas');

		const dialog = await screen.findByRole('alertdialog', {
			name: 'Quitar 2 filas',
		});

		expect(dialog).toHaveTextContent('Se quitarán 2 filas con datos.');

		await userEvent.click(
			within(dialog).getByRole('button', { name: 'Cancelar' }),
		);

		expect(grid.count()).toBe(3);

		rightClick(cell(2, 'Código'));
		choose('Quitar 2 filas');
		await userEvent.click(
			within(await screen.findByRole('alertdialog')).getByRole('button', {
				name: 'Quitar',
			}),
		);
		await waitFor(() => {
			expect(grid.getRows().map(({ code }) => code)).toStrictEqual([
				'200097',
			]);
		});
	});

	test('fills the value of a cell down the rows with data, up to an empty one', () => {
		const { grid, cell } = renderGrid({
			emptyRows: 6,
			defaultRows: [
				{ code: 'A', location: 'LOC01', row: 1 },
				{ code: 'B', row: 2 },
				{ code: 'C', row: 3 },
				{ code: 'E', row: 5 },
			],
		});

		rightClick(cell(1, 'Local'));
		choose('Rellenar hacia abajo');

		expect(grid.getRows().map(({ location }) => location)).toStrictEqual([
			'LOC01',
			'LOC01',
			'LOC01',
			'',
		]);
	});

	test('never lets a duplicate of a row of a file keep its source', () => {
		const { grid, row } = renderGrid({
			defaultRows: [{ code: 'A', source: { row: 4, sheet: 'Hoja1' } }],
			emptyRows: 2,
		});

		rightClick(within(row(1) as HTMLElement).getByRole('rowheader'));
		choose(DUPLICATE);

		const [original, copy] = grid.getRows();

		expect(original.source).toStrictEqual({ row: 4, sheet: 'Hoja1' });
		expect(copy.source).toBeUndefined();
	});

	test('inserts and duplicates no row past maxRows', () => {
		const { row, rows } = renderGrid({
			emptyRows: 1,
			maxRows: 5,
			defaultRows: [
				{ code: 'A', row: 1 },
				{ code: 'B', row: 2 },
				{ code: 'C', row: 3 },
			],
		});
		const number = () =>
			within(row(1) as HTMLElement).getByRole('rowheader');

		expect(rows().length).toBeLessThan(5);

		// a full grid takes no more: the action is off, and choosing it does nothing
		for (const label of [
			DUPLICATE,
			INSERT_ABOVE,
			DUPLICATE,
			INSERT_ABOVE,
		]) {
			rightClick(number());
			choose(label);
		}

		expect(rows()).toHaveLength(5);

		// full: the three actions are off
		rightClick(number());

		for (const label of [INSERT_ABOVE, 'Insertar fila abajo', DUPLICATE])
			expect(item(label)).toHaveAttribute('aria-disabled', 'true');
	});
});
