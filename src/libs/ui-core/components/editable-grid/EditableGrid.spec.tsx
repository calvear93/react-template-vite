import {
	act,
	cleanup,
	fireEvent,
	render,
	screen,
	waitFor,
	within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, useEffect } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { UiProvider } from '../../theme/Ui.provider.tsx';
import { dismissToast } from '../toast/toast.store.ts';
import {
	COLUMNS,
	focus,
	type Key,
	paste,
	press,
	renderGrid,
	type,
} from './editable-grid.fixture.tsx';
import { useEditableGrid } from './editable-grid.hook.ts';
import { EditableGrid } from './EditableGrid.tsx';
import buttonStyles from '../button/Button.module.css';

/** What a row that is wrong carries. */
const MARKED = 'data-error';

/** Two rows that go back to their grid rows, an empty one between them. */
const PLACED = [
	{ code: '200326', row: 1 },
	{ code: '200327', row: 3 },
] as const;

inChile();

describe(EditableGrid, () => {
	// hooks
	afterEach(() => {
		cleanup();
		dismissToast();
	});

	// tests
	test('draws its head, the row numbers and its empty rows', () => {
		const { rows, table } = renderGrid({ emptyRows: 3 });

		expect(
			within(table)
				.getAllByRole('columnheader')
				.map((head) => head.textContent),
		).toStrictEqual([
			'#',
			'Pedido',
			'Código',
			'Cantidad',
			'Local',
			'Quitar',
		]);
		expect(rows()).toHaveLength(3);
		expect(
			within(table)
				.getAllByRole('rowheader')
				.map((head) => head.textContent),
		).toStrictEqual(['1', '2', '3']);
	});

	test('removes with buttons that turn red only when they are about to', () => {
		renderGrid({ emptyRows: 1 });

		for (const name of ['Quitar fila 1', 'Vaciar'])
			expect(screen.getByRole('button', { name })).toHaveClass(
				buttonStyles.ghostDestructive,
			);
	});

	test('says how many rows have data, and shows the example of a column in its first empty row only', () => {
		const { cell } = renderGrid({ emptyRows: 3 });

		expect(screen.getByText('0 filas con datos de 3')).toBeInTheDocument();
		expect(cell(1, 'Código')).toHaveAttribute('placeholder', '200326');
		expect(cell(2, 'Código')).toHaveAttribute('placeholder', '');
	});

	test('says how many rows it has, and which one each row is', () => {
		const { row, table } = renderGrid({ emptyRows: 3 });

		expect(table).toHaveAttribute('aria-rowcount', '4');
		expect(row(2)).toHaveAttribute('aria-rowindex', '3');
	});

	test('keeps the class and the ref given on its root, with its own', () => {
		const ref = createRef<HTMLDivElement>();

		render(
			<UiProvider>
				<EditableGrid
					className='extra'
					columns={COLUMNS}
					data-testid='root'
					label='Artículos'
					ref={ref}
				/>
			</UiProvider>,
		);

		expect(screen.getByTestId('root')).toHaveClass('extra');
		expect(ref.current).toBe(screen.getByTestId('root'));
	});

	test('shows the note given above its rows, and takes other texts', () => {
		renderGrid({
			addCount: 5,
			help: 'Pegue aquí sus filas',
			labels: { empty: 'Limpiar', remove: undefined },
		});

		expect(screen.getByText('Pegue aquí sus filas')).toBeInTheDocument();
		expect(
			screen.getByRole('button', { name: 'Limpiar' }),
		).toBeInTheDocument();
		expect(
			screen.getByRole('button', { name: 'Agregar 5 filas' }),
		).toBeInTheDocument();
		// a text given as undefined is one not given
		expect(
			screen.getByRole('columnheader', { name: 'Quitar' }),
		).toBeInTheDocument();
	});

	test('pastes no more rows than maxRows allows', () => {
		const { grid, cell } = renderGrid({ emptyRows: 1, maxRows: 2 });

		paste(cell(1, 'Código'), '200326\t2\n200327\t1\n200036\t3\n');

		expect(grid.getRows().map(({ code }) => code)).toStrictEqual([
			'200326',
			'200327',
		]);
	});

	test('fills a block pasted from a spreadsheet from the cell, adding the rows it needs', () => {
		const onRowsChange = vi.fn();
		const { grid, cell, rows } = renderGrid({ emptyRows: 2, onRowsChange });

		expect(
			paste(
				cell(1, 'Código'),
				'200326\t2\tloc01\n200327\t1\tloc02\n200036\t3\tloc01\n',
			),
		).toBe(true);
		expect(
			grid
				.getRows()
				.map(({ code, location, quantity }) => [
					code,
					quantity,
					location,
				]),
		).toStrictEqual([
			['200326', '2', 'LOC01'],
			['200327', '1', 'LOC02'],
			['200036', '3', 'LOC01'],
		]);
		// one empty row after the block, to go on typing
		expect(rows()).toHaveLength(4);
		// told once, with how many rows have data
		expect(onRowsChange).toHaveBeenCalledExactlyOnceWith(3);
		// a single value is the browser's
		expect(paste(cell(4, 'Código'), '200326')).toBe(false);
	});

	test('moves down with Enter and ↓, up with ↑, and adds a row past the last one', () => {
		const { cell, rows } = renderGrid({ emptyRows: 2 });

		focus(cell(1, 'Código'));
		press(cell(1, 'Código'), 'Enter');

		expect(cell(2, 'Código')).toHaveFocus();

		press(cell(2, 'Código'), 'ArrowDown');

		expect(rows()).toHaveLength(3);
		expect(cell(3, 'Código')).toHaveFocus();

		press(cell(3, 'Código'), 'ArrowUp');

		expect(cell(2, 'Código')).toHaveFocus();
		// nothing above the first row
		press(cell(1, 'Código'), 'ArrowUp');

		expect(rows()).toHaveLength(3);
	});

	test('adds no row past maxRows, with Enter or with its button', async () => {
		const { cell, rows } = renderGrid({ emptyRows: 2, maxRows: 3 });

		await userEvent.click(
			screen.getByRole('button', { name: 'Agregar 10 filas' }),
		);

		expect(rows()).toHaveLength(3);

		focus(cell(3, 'Código'));
		press(cell(3, 'Código'), 'Enter');

		expect(rows()).toHaveLength(3);
		expect(cell(3, 'Código')).toHaveFocus();
	});

	test('takes the value of the typed row above in an empty cell of a column that inherits', () => {
		const { grid, cell } = renderGrid({ emptyRows: 4 });

		type(cell(1, 'Pedido'), 'P-0004888');
		type(cell(1, 'Código'), '200326');
		type(cell(2, 'Código'), '200327');

		expect(cell(2, 'Pedido')).toHaveAttribute('placeholder', 'P-0004888');
		expect(grid.getRows().map((row) => row.order)).toStrictEqual([
			'P-0004888',
			'P-0004888',
		]);
		expect(grid.getRows()[1].gridRow).toBe(2);
		expect(grid.count()).toBe(2);
	});

	test('never lets a row with a source inherit, and fill() leaves the value the typed rows take', () => {
		const { grid, cell } = renderGrid({
			defaultRows: [
				{
					code: '200326',
					order: 'H1',
					source: { row: 7, sheet: 'P1' },
				},
				{ code: '200327', source: { row: 8, sheet: 'P1' } },
			],
		});

		expect(grid.getRows().map((row) => row.order)).toStrictEqual([
			'H1',
			'',
		]);
		expect(grid.getRows()[1].source).toStrictEqual({
			row: 8,
			sheet: 'P1',
		});

		act(() => {
			grid.fill('order', 'H9');
		});
		type(cell(3, 'Código'), '200036');

		expect(grid.getRows().map((row) => row.order)).toStrictEqual([
			'H9',
			'H9',
			'H9',
		]);
	});

	test('shows a value out of the options of a select as it is, marked', () => {
		const { cell } = renderGrid({
			defaultRows: [{ code: '200326', location: 'BOT99', row: 1 }],
		});
		const select = cell<HTMLSelectElement>(1, 'Local');

		expect(select).toHaveValue('BOT99');
		expect(select).toBeInvalid();
		expect(
			within(select).getByRole('option', {
				name: 'BOT99 (no habilitado)',
			}),
		).toBeInTheDocument();
	});

	test('leaves a key or a press in the open list of a select to the list', () => {
		const { cell, rows } = renderGrid({ emptyRows: 2 });
		const select = cell<HTMLSelectElement>(1, 'Local');
		const option = within(select).getByRole('option', { name: 'LOC02' });

		focus(select);

		// where the kit draws the list, its options are in the select and their keys reach the grid
		expect(press(option, 'Enter')).toBe(false);
		expect(press(option, 'Delete')).toBe(false);
		expect(fireEvent.contextMenu(option)).toBe(true);
		expect(rows()).toHaveLength(2);
		expect(select).toHaveFocus();
	});

	test('moves down with Enter from a select whose list is closed', () => {
		const { cell } = renderGrid({ emptyRows: 2 });

		focus(cell(1, 'Local'));

		expect(press(cell(1, 'Local'), 'Enter')).toBe(true);
		expect(cell(2, 'Local')).toHaveFocus();
	});

	test('takes the option chosen over a value that is not allowed: its mark goes', async () => {
		const { grid, cell } = renderGrid({
			defaultRows: [{ code: '200326', location: 'BOT99', row: 1 }],
		});

		await userEvent.selectOptions(cell(1, 'Local'), 'LOC02');

		expect(cell(1, 'Local')).toBeValid();
		expect(
			within(cell(1, 'Local')).queryByRole('option', {
				name: /no habilitado/u,
			}),
		).not.toBeInTheDocument();
		expect(grid.getRows()[0].location).toBe('LOC02');
	});

	test('puts each row back in its grid row, so its errors land on it', () => {
		const { grid, cell, row } = renderGrid({ defaultRows: PLACED });

		act(() => {
			grid.markErrors([{ message: 'Cantidad no válida', row: 3 }]);
		});

		expect(cell(2, 'Código')).toHaveValue('');
		expect(cell(3, 'Código')).toHaveValue('200327');
		expect(row(3)).toHaveAttribute(MARKED);
	});

	test('says what is wrong with a row on its mark and with its first cell, and counts the rows with error', () => {
		const { grid, cell, row } = renderGrid({ defaultRows: PLACED });

		act(() => {
			grid.markErrors([{ message: 'Cantidad no válida', row: 3 }]);
		});

		expect(cell(3, 'Pedido')).toHaveAccessibleDescription(
			'Cantidad no válida',
		);
		expect(
			within(row(3) as HTMLElement).getByRole('button', {
				name: 'Fila con error',
			}),
		).toBeInTheDocument();
		expect(screen.getByText('1 fila con error')).toBeInTheDocument();
	});

	test('takes the mark of a row away as soon as the row is being fixed', () => {
		const { grid, cell, row } = renderGrid({ defaultRows: PLACED });

		act(() => {
			grid.markErrors([{ message: 'Cantidad no válida', row: 3 }]);
		});
		type(cell(3, 'Cantidad'), '1');

		expect(row(3)).not.toHaveAttribute(MARKED);
		expect(cell(3, 'Pedido')).not.toHaveAccessibleDescription();
		expect(screen.queryByText('1 fila con error')).not.toBeInTheDocument();
	});

	test('takes every mark away with clearErrors()', () => {
		const { grid, row } = renderGrid({
			defaultRows: [{ code: '200326', row: 1 }],
		});

		act(() => {
			grid.markErrors([{ message: 'Falta la cantidad', row: 1 }]);
		});

		expect(row(1)).toHaveAttribute(MARKED);

		act(() => {
			grid.clearErrors();
		});

		expect(row(1)).not.toHaveAttribute(MARKED);
	});

	test('puts a row past maxRows after the others, never a grid that long', () => {
		const { cell, rows } = renderGrid({
			maxRows: 10,
			defaultRows: [
				{ code: '200326', row: 1 },
				{ code: '200327', row: 1_000_000 },
			],
		});

		expect(cell(2, 'Código')).toHaveValue('200327');
		expect(rows().length).toBeLessThan(20);
	});

	test('marks the error of a row by its source', () => {
		const { grid, row } = renderGrid({
			defaultRows: [{ code: '200327', source: { row: 8, sheet: 'P1' } }],
		});

		act(() => {
			grid.markErrors([
				{
					message: 'Falta el episodio',
					source: { row: 8, sheet: 'P1' },
				},
			]);
		});

		expect(row(1)).toHaveAttribute(MARKED);
	});

	test('removes a row with its trash, and empties only once confirmed when it has data', async () => {
		const onRowsChange = vi.fn();
		const { grid } = renderGrid({
			onRowsChange,
			defaultRows: [
				{ code: '200326', row: 1 },
				{ code: '200327', row: 2 },
			],
		});

		await userEvent.click(
			screen.getByRole('button', { name: 'Quitar fila 1' }),
		);

		expect(grid.getRows().map((row) => row.code)).toStrictEqual(['200327']);

		await userEvent.click(screen.getByRole('button', { name: 'Vaciar' }));

		const dialog = screen.getByRole('alertdialog', {
			name: 'Vaciar la grilla',
		});

		expect(dialog).toHaveTextContent('Se quitará la fila con datos.');

		await userEvent.click(
			within(dialog).getByRole('button', { name: 'Vaciar' }),
		);
		await waitFor(() => {
			expect(grid.count()).toBe(0);
		});

		expect(onRowsChange).toHaveBeenCalledTimes(2);

		// with nothing in it, no question
		await userEvent.click(screen.getByRole('button', { name: 'Vaciar' }));

		expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
	});

	test('keeps its rows when the person does not confirm', async () => {
		const { grid } = renderGrid({
			defaultRows: [{ code: '200326', row: 1 }],
		});

		await userEvent.click(screen.getByRole('button', { name: 'Vaciar' }));
		await userEvent.click(
			within(screen.getByRole('alertdialog')).getByRole('button', {
				name: 'Cancelar',
			}),
		);

		expect(grid.count()).toBe(1);
	});

	test('does what its controller was asked before it was in the page', () => {
		const Early = () => {
			const grid = useEditableGrid<Key>();

			// asked before the grid is there: it waits for it
			useEffect(() => {
				grid.markErrors([{ message: 'Sin stock', row: 1 }]);
			}, [grid]);

			if (grid.count() === 0) grid.setRows([{ code: '200326' }]);

			return (
				<UiProvider>
					<EditableGrid
						columns={COLUMNS}
						grid={grid}
						label='Artículos'
					/>
				</UiProvider>
			);
		};

		render(<Early />);

		expect(screen.getByLabelText('Código, fila 1')).toHaveValue('200326');
		expect(screen.getByText('1 fila con error')).toBeInTheDocument();
	});

	test('uses a controller of its own when it is given none', () => {
		const onRowsChange = vi.fn();

		render(
			<UiProvider>
				<EditableGrid
					columns={COLUMNS}
					label='Artículos'
					onRowsChange={onRowsChange}
				/>
			</UiProvider>,
		);

		type(screen.getByLabelText('Código, fila 1'), '200326');

		expect(onRowsChange).toHaveBeenCalledOnce();
		expect(screen.getByText('1 fila con datos de 15')).toBeInTheDocument();
	});

	test('takes other columns when they change, keeping the cells of the ones that stay', () => {
		const Changing = ({ wide }: { wide: boolean }) => (
			<UiProvider>
				<EditableGrid
					columns={wide ? COLUMNS : COLUMNS.slice(0, 2)}
					defaultRows={[{ code: '200326', quantity: 2 }]}
					label='Artículos'
				/>
			</UiProvider>
		);
		const { rerender } = render(<Changing wide />);

		rerender(<Changing wide={false} />);

		expect(screen.getByLabelText('Código, fila 1')).toHaveValue('200326');
		expect(
			screen.queryByLabelText('Cantidad, fila 1'),
		).not.toBeInTheDocument();
	});
});
