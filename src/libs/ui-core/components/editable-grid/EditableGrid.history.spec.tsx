import { act, cleanup, fireEvent, screen } from '@testing-library/react';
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
	type,
} from './editable-grid.fixture.tsx';
import { type EditableGridInputRow } from './EditableGrid.tsx';

const ROWS: readonly EditableGridInputRow<Key>[] = [
	{ code: 'A', location: 'LOC01', order: 'H1', quantity: '1', row: 1 },
	{ code: 'B', quantity: '2', row: 2 },
	{ code: 'C', quantity: '3', row: 3 },
];

const loaded = () => {
	const view = renderGrid({ defaultRows: ROWS, emptyRows: 6 });

	return {
		...view,
		codes: () => view.grid.getRows().map(({ code }) => code),
		head: (title: string) =>
			screen.getByRole('columnheader', { name: title }),
	};
};

inChile();

describe('EditableGrid history, columns and fill handle', () => {
	// hooks
	beforeEach(() => {
		mockPopover();
	});

	afterEach(() => {
		cleanup();
		dismissToast();
	});

	// tests
	test('shows the inherited value only on a row with other data, never on an empty one', () => {
		const { cell } = renderGrid({ emptyRows: 4 });

		type(cell(1, 'Pedido'), 'P-0004888');
		type(cell(1, 'Código'), '200326');

		// the first empty row shows the example of the column, the next ones nothing
		expect(cell(2, 'Pedido')).toHaveAttribute('placeholder', 'P-0000…');
		expect(cell(3, 'Pedido')).toHaveAttribute('placeholder', '');

		type(cell(2, 'Código'), '200327');

		expect(cell(2, 'Pedido')).toHaveAttribute('placeholder', 'P-0004888');
		expect(cell(3, 'Pedido')).toHaveAttribute('placeholder', 'P-0000…');
		expect(cell(4, 'Pedido')).toHaveAttribute('placeholder', '');
	});

	test('undoes and redoes a paste with Ctrl+Z, Ctrl+Y and Ctrl+Shift+Z', () => {
		const { cell, codes } = loaded();
		const target = cell(4, 'Código');
		const steps: string[][] = [];
		const then = (key: string, shiftKey = false) => {
			press(cell(4, 'Código'), key, { ctrlKey: true, shiftKey });
			steps.push(codes());
		};

		focus(target);
		paste(target, 'D\t4\nE\t5');
		steps.push(codes());
		then('z');
		then('y');
		then('z');
		then('Z', true);

		expect(steps).toStrictEqual([
			['A', 'B', 'C', 'D', 'E'],
			['A', 'B', 'C'],
			['A', 'B', 'C', 'D', 'E'],
			['A', 'B', 'C'],
			['A', 'B', 'C', 'D', 'E'],
		]);
		// the focus is back on the active cell
		expect(cell(4, 'Código')).toHaveFocus();
	});

	test('has nothing to undo at first, and nothing to redo after a new change', () => {
		const { cell, codes } = loaded();

		focus(cell(1, 'Código'));
		press(cell(1, 'Código'), 'z', { ctrlKey: true });
		press(cell(1, 'Código'), 'y', { ctrlKey: true });

		expect(codes()).toStrictEqual(['A', 'B', 'C']);

		type(cell(1, 'Código'), 'X');
		press(cell(1, 'Código'), 'z', { ctrlKey: true });
		type(cell(2, 'Código'), 'Y');
		press(cell(2, 'Código'), 'y', { ctrlKey: true });

		expect(codes()).toStrictEqual(['A', 'Y', 'C']);
	});

	test('undoes a confirmed cell, and leaves Ctrl+Z to the input while its text is being typed', () => {
		const { cell, codes } = loaded();
		const code = cell(2, 'Código');

		focus(code);
		fireEvent.input(code, { target: { value: 'BX' } });

		// the input undoes its own characters
		expect(fireEvent.keyDown(code, { ctrlKey: true, key: 'z' })).toBe(true);

		fireEvent.blur(code);

		expect(codes()).toStrictEqual(['A', 'BX', 'C']);

		press(cell(2, 'Código'), 'z', { ctrlKey: true });

		expect(codes()).toStrictEqual(['A', 'B', 'C']);
	});

	test('forgets the history when the rows come from outside', () => {
		const { grid, cell, codes } = loaded();

		act(() => {
			grid.fill('location', 'LOC02');
			grid.setRows([{ code: 'Z', row: 1 }]);
		});
		press(cell(1, 'Código'), 'z', { ctrlKey: true });

		expect(codes()).toStrictEqual(['Z']);
	});

	test('undoes a fill() of a column', () => {
		const { grid, cell } = loaded();

		act(() => {
			grid.fill('location', 'LOC02');
		});

		expect(grid.getRows().map(({ location }) => location)).toStrictEqual([
			'LOC02',
			'LOC02',
			'LOC02',
		]);

		focus(cell(1, 'Código'));
		press(cell(1, 'Código'), 'z', { ctrlKey: true });

		expect(grid.getRows().map(({ location }) => location)).toStrictEqual([
			'LOC01',
			'',
			'',
		]);
	});

	test('selects a column from its title, several with Shift, and every cell from the #', () => {
		const { head, selected } = loaded();

		fireEvent.mouseDown(head('Código'), { button: 0 });

		expect(selected()).toHaveLength(6);
		expect(head('Código')).toHaveAttribute('data-selected');
		expect(head('Cantidad')).not.toHaveAttribute('data-selected');

		fireEvent.mouseDown(head('Cantidad'), { button: 0, shiftKey: true });

		expect(selected()).toHaveLength(12);

		fireEvent.mouseDown(head('#'), { button: 0 });

		expect(selected()).toHaveLength(24);
	});

	test('selects nothing from a title with another button, nor from the head of the trash', () => {
		const { head, selected } = loaded();

		fireEvent.mouseDown(head('Código'), { button: 1 });
		fireEvent.mouseDown(head('Quitar'), { button: 0 });

		expect(selected()).toStrictEqual([]);
	});

	test('copies a whole column without the empty rows at its end', () => {
		const { cell, head } = loaded();

		fireEvent.mouseDown(head('Código'), { button: 0 });

		expect(take(cell(1, 'Código'))).toBe('A\nB\nC');
	});

	test('selects every cell with Ctrl+A once the text of the cell is marked', () => {
		const { cell, selected } = loaded();
		const code = cell(1, 'Código');

		focus(code);
		code.setSelectionRange(0, 0);

		// the first one marks the text of the cell: the browser's
		expect(press(code, 'a', { ctrlKey: true })).toBe(false);
		expect(selected()).toStrictEqual([]);

		code.setSelectionRange(0, code.value.length);

		expect(press(code, 'a', { ctrlKey: true })).toBe(true);
		expect(selected()).toHaveLength(24);
	});

	test('repeats the selected rows down to where the handle is dragged, and up', () => {
		const { cell, handle, previews } = loaded();
		const places = () =>
			[1, 2, 3, 4, 5].map((row) => cell(row, 'Local').value);

		// the places of the first two rows: LOC01 and none
		focus(cell(1, 'Local'));
		fireEvent.mouseDown(cell(2, 'Local'), { button: 0, shiftKey: true });
		fireEvent.pointerDown(handle(), { button: 0 });
		fireEvent.pointerMove(cell(5, 'Local'));

		expect(previews()).toBe(3);

		fireEvent.pointerUp(document);

		expect(places()).toStrictEqual(['LOC01', '', 'LOC01', '', 'LOC01']);
		expect(previews()).toBe(0);

		press(cell(1, 'Local'), 'z', { ctrlKey: true });

		expect(cell(3, 'Local')).toHaveValue('');

		// up: the pattern ends at its last row
		focus(cell(4, 'Código'));
		type(cell(4, 'Código'), 'D');
		type(cell(5, 'Código'), 'E');
		focus(cell(4, 'Código'));
		fireEvent.mouseDown(cell(5, 'Código'), { button: 0, shiftKey: true });
		fireEvent.pointerDown(handle(), { button: 0 });
		fireEvent.pointerMove(cell(1, 'Código'));
		fireEvent.pointerUp(document);

		expect(
			[1, 2, 3, 4, 5].map((row) => cell(row, 'Código').value),
		).toStrictEqual(['E', 'D', 'E', 'D', 'E']);
	});

	test('fills nothing when the drag of the handle ends on the selection, or is cancelled', () => {
		const { cell, codes, handle, previews } = loaded();

		focus(cell(1, 'Código'));
		// neither another button nor a grid without a selection starts a drag
		fireEvent.pointerDown(handle(), { button: 2 });
		fireEvent.pointerMove(cell(3, 'Código'));

		expect(previews()).toBe(0);

		fireEvent.pointerDown(handle(), { button: 0 });
		fireEvent.pointerMove(cell(3, 'Código'));
		fireEvent.pointerMove(cell(1, 'Código'));
		fireEvent.pointerUp(document);

		expect(codes()).toStrictEqual(['A', 'B', 'C']);

		fireEvent.pointerDown(handle(), { button: 0 });
		fireEvent.pointerMove(cell(3, 'Código'));
		fireEvent.pointerCancel(document);

		expect(codes()).toStrictEqual(['A', 'B', 'C']);
		expect(previews()).toBe(0);
	});

	test('fills down to the last row with data that follows on a double click of the handle', () => {
		const { grid, cell, handle } = loaded();

		focus(cell(1, 'Cantidad'));
		fireEvent.doubleClick(handle());

		expect(grid.getRows().map(({ quantity }) => quantity)).toStrictEqual([
			'1',
			'1',
			'1',
		]);

		// nothing follows the last row with data
		focus(cell(3, 'Código'));
		fireEvent.doubleClick(handle());

		expect(grid.count()).toBe(3);
	});
});
