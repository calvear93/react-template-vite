import { cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { mockPopover } from '../../__mocks__/popover.mock.ts';
import { dismissToast } from '../toast/toast.store.ts';
import {
	focus,
	type Key,
	paste,
	press,
	renderGrid,
	take,
} from './editable-grid.fixture.tsx';
import { type EditableGridInputRow } from './EditableGrid.tsx';

const ROWS: readonly EditableGridInputRow<Key>[] = [
	{ code: '200326', location: 'LOC01', order: 'H1', quantity: '2', row: 1 },
	{ code: '200036', quantity: '1', row: 2 },
	{ code: '200097', quantity: '4', row: 3 },
];

const loaded = () => {
	const view = renderGrid({ defaultRows: ROWS, emptyRows: 5 });

	return {
		...view,
		/** A drag of the mouse from a cell to another one. */
		drag: (from: [number, string], to: [number, string]) => {
			fireEvent.mouseDown(view.cell(...from), { button: 0 });
			focus(view.cell(...from));
			fireEvent.mouseOver(view.cell(...to), { buttons: 1 });
			fireEvent.mouseUp(view.cell(...to));
		},
		number: (row: number) =>
			within(view.row(row) as HTMLElement).getByRole('rowheader'),
	};
};

inChile();

describe('EditableGrid selection', () => {
	// hooks
	beforeEach(() => {
		mockPopover();
	});

	afterEach(() => {
		cleanup();
		dismissToast();
	});

	// tests
	test('selects the cells a drag goes over, drawn with their edges', () => {
		const { body, cell, drag, selected, td } = loaded();

		drag([1, 'Código'], [2, 'Cantidad']);

		expect(selected()).toStrictEqual([
			'1:code',
			'1:quantity',
			'2:code',
			'2:quantity',
		]);
		// a drag marks cells now, not the texts of the table
		expect(body).toHaveAttribute('data-multi');
		expect(td(cell(1, 'Código'))).toHaveAttribute(
			'data-range',
			'in top left',
		);
		expect(td(cell(2, 'Cantidad'))).toHaveAttribute(
			'data-range',
			'in right bottom',
		);
	});

	test('ends the drag when the button is no longer pressed', () => {
		const { cell, selected } = loaded();

		fireEvent.mouseDown(cell(1, 'Código'), { button: 0 });
		// released out of the grid: the next cell the pointer is over selects nothing
		fireEvent.mouseOver(cell(2, 'Cantidad'), { buttons: 0 });
		fireEvent.mouseOver(cell(3, 'Cantidad'), { buttons: 1 });

		expect(selected()).toStrictEqual([]);
	});

	test('goes back to the active cell when it is typed in', () => {
		const { cell, drag, selected } = loaded();

		drag([1, 'Código'], [2, 'Cantidad']);
		fireEvent.input(cell(1, 'Código'), { target: { value: '9' } });

		expect(selected()).toStrictEqual([]);
	});

	test('extends with Shift and a click, and with Shift and the arrows', () => {
		const { cell, selected } = loaded();

		focus(cell(1, 'Pedido'));
		fireEvent.mouseDown(cell(3, 'Código'), { button: 0, shiftKey: true });

		expect(selected()).toHaveLength(6);

		press(cell(1, 'Pedido'), 'Escape');

		expect(selected()).toStrictEqual([]);

		// on a text, → moves its caret first: cells only from its end
		const code = cell(1, 'Código');

		focus(code);
		code.setSelectionRange(0, 0);
		press(code, 'ArrowRight', { shiftKey: true });

		expect(selected()).toStrictEqual([]);

		code.setSelectionRange(6, 6);
		press(code, 'ArrowRight', { shiftKey: true });
		press(code, 'ArrowDown', { shiftKey: true });

		expect(selected()).toStrictEqual([
			'1:code',
			'1:quantity',
			'2:code',
			'2:quantity',
		]);

		press(code, 'ArrowLeft', { shiftKey: true });
		press(code, 'ArrowUp', { shiftKey: true });

		expect(selected()).toStrictEqual([]);
	});

	test('selects whole rows from their numbers', () => {
		const { cell, number, selected } = loaded();

		fireEvent.mouseDown(number(1), { button: 0 });
		fireEvent.mouseDown(number(2), { button: 0, shiftKey: true });

		expect(selected()).toHaveLength(8);
		expect(cell(1, 'Pedido')).toHaveFocus();
	});

	test('copies the selection as cells of a spreadsheet with Ctrl+C, and Ctrl+X empties it', () => {
		const { grid, cell, drag } = loaded();

		drag([1, 'Código'], [3, 'Cantidad']);

		expect(take(cell(1, 'Código'))).toBe('200326\t2\n200036\t1\n200097\t4');
		expect(take(cell(1, 'Código'), 'cut')).toBe(
			'200326\t2\n200036\t1\n200097\t4',
		);
		// the first row keeps its order and its place; the others, empty, are no rows
		expect(
			grid
				.getRows()
				.map(({ code, order, quantity }) => [order, code, quantity]),
		).toStrictEqual([['H1', '', '']]);
	});

	test('copies a whole cell with no text marked, and leaves marked text to the browser', () => {
		const { cell } = loaded();
		const code = cell(2, 'Código');

		focus(code);
		code.setSelectionRange(2, 2);

		expect(take(code)).toBe('200036');

		code.setSelectionRange(0, 3);

		expect(take(code)).toBeUndefined();
		expect(take(code, 'cut')).toBeUndefined();
	});

	test('pastes a single value in every selected cell, and a block from its corner', () => {
		const { grid, cell, drag, selected } = loaded();

		drag([1, 'Cantidad'], [3, 'Cantidad']);

		expect(paste(cell(1, 'Cantidad'), '9')).toBe(true);
		expect(grid.getRows().map(({ quantity }) => quantity)).toStrictEqual([
			'9',
			'9',
			'9',
		]);

		drag([2, 'Código'], [3, 'Código']);
		paste(cell(2, 'Código'), 'A\t1\nB\t2\nC\t3');

		expect(
			grid.getRows().map(({ code, quantity }) => `${code}/${quantity}`),
		).toStrictEqual(['200326/9', 'A/1', 'B/2', 'C/3']);
		expect(selected()).toStrictEqual([
			'2:code',
			'2:quantity',
			'3:code',
			'3:quantity',
			'4:code',
			'4:quantity',
		]);
	});

	test('empties the selection with Supr, and Supr in one cell stays the browser’s', () => {
		const { grid, cell, drag } = loaded();
		const one = cell(1, 'Código');

		focus(one);

		expect(press(one, 'Delete')).toBe(false);
		expect(grid.getRows()[0].code).toBe('200326');

		drag([1, 'Código'], [2, 'Cantidad']);

		expect(press(cell(1, 'Código'), 'Delete')).toBe(true);
		// the second row, empty now, is no row; the first keeps its order
		expect(
			grid.getRows().map(({ code, quantity }) => [code, quantity]),
		).toStrictEqual([
			['', ''],
			['200097', '4'],
		]);
	});

	test('fills down with Ctrl+D: the first row of the selection, or the rows with data under one', () => {
		const { grid, cell, drag } = loaded();

		drag([1, 'Local'], [3, 'Local']);
		press(cell(1, 'Local'), 'd', { ctrlKey: true });

		expect(grid.getRows().map(({ location }) => location)).toStrictEqual([
			'LOC01',
			'LOC01',
			'LOC01',
		]);

		const quantity = cell(2, 'Cantidad');

		focus(quantity);
		press(quantity, 'd', { ctrlKey: true });

		expect(grid.getRows().map((row) => row.quantity)).toStrictEqual([
			'2',
			'1',
			'1',
		]);

		// nothing under the last row with data: nothing to fill
		focus(cell(3, 'Cantidad'));
		press(cell(3, 'Cantidad'), 'd', { ctrlKey: true });

		expect(grid.count()).toBe(3);
	});

	test('keeps the focus where it is on the press of a right click inside the selection', () => {
		const { cell, drag } = loaded();

		drag([2, 'Código'], [3, 'Código']);

		expect(fireEvent.mouseDown(cell(3, 'Código'), { button: 2 })).toBe(
			false,
		);
		expect(fireEvent.mouseDown(cell(1, 'Código'), { button: 2 })).toBe(
			true,
		);
	});

	test('acts on the rows of the selection from its menu', () => {
		const { grid, cell, drag, selected } = loaded();

		drag([2, 'Código'], [3, 'Código']);
		fireEvent.contextMenu(cell(3, 'Código'), { clientX: 10, clientY: 10 });

		const labels = screen
			.getAllByRole('menuitem')
			.map((item) => item.textContent);

		expect(
			screen.getByRole('menu', { name: 'Acciones de las filas 2 a 3' }),
		).toBeInTheDocument();
		expect(labels).toContain('Duplicar 2 filas');
		expect(labels).toContain('Vaciar 2 celdasSupr');

		fireEvent.click(
			screen.getByRole('menuitem', { name: 'Duplicar 2 filas' }),
		);

		expect(grid.getRows().map(({ code }) => code)).toStrictEqual([
			'200326',
			'200036',
			'200097',
			'200036',
			'200097',
		]);
		expect(selected()).toContain('4:code');
	});

	test('selects the cell or the row a right click lands on, out of the selection', () => {
		const { cell, drag, number, selected } = loaded();

		drag([2, 'Código'], [3, 'Código']);
		fireEvent.contextMenu(cell(1, 'Cantidad'));

		expect(selected()).toStrictEqual([]);
		expect(
			screen.getByRole('menu', { name: 'Acciones de la fila 1' }),
		).toBeInTheDocument();

		fireEvent.contextMenu(number(3));

		expect(selected()).toHaveLength(4);
		expect(
			screen.getByRole('menu', { name: 'Acciones de la fila 3' }),
		).toBeInTheDocument();
	});
});
