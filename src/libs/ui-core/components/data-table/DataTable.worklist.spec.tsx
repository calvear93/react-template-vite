import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import {
	DataTable,
	type DataTableColumn,
	type DataTableProps,
} from './DataTable.tsx';

inChile();

interface Leave {
	id: number;
	days: number;
	folio: string;
	worker: string;
}

const LEAVES: Leave[] = [
	{ id: 1, days: 7, folio: 'LM-1001', worker: 'Ana Pérez' },
	{ id: 2, days: 3, folio: 'LM-1002', worker: 'Juan Soto' },
	{ id: 3, days: 15, folio: 'LM-1003', worker: 'María Rojas' },
	{ id: 4, days: 30, folio: 'LM-1004', worker: 'Luis Vera' },
];

const COLUMNS: DataTableColumn<Leave>[] = [
	{ id: 'folio', header: 'Folio', cell: (leave) => leave.folio },
	{ id: 'worker', header: 'Trabajador', cell: (leave) => leave.worker },
	{
		id: 'days',
		header: <abbr title='Días de reposo'>Días</abbr>,
		numeric: true,
		cell: (leave) => leave.days,
	},
	{
		id: 'actions',
		header: 'Acciones',
		hideable: false,
		kind: 'actions',
		cell: (leave) => <button type='button'>Ver {leave.folio}</button>,
	},
];

const ALL = 'Seleccionar todo';
const FIRST = 'Seleccionar LM-1001';
const SECOND = 'Seleccionar LM-1002';
const THIRD = 'Seleccionar LM-1003';
const FOURTH = 'Seleccionar LM-1004';
const WORKER = 'Trabajador';
const COMPACT = 'Compacta';
const VIEW_KEY = 'leaves.view';
const DENSITY = 'data-density';
const BUSY = 'aria-busy';

const getId = (leave: Leave) => leave.id;

const table = (props: Partial<DataTableProps<Leave>> = {}) => (
	<DataTable
		caption='Bandeja de licencias'
		columns={COLUMNS}
		data-testid='surface'
		getRowId={getId}
		rows={LEAVES}
		{...props}
	/>
);

const renderTable = (props: Partial<DataTableProps<Leave>> = {}) =>
	render(table(props));

const surface = () => screen.getByTestId('surface');

const checkbox = (name: string) => screen.getByRole('checkbox', { name });

const headers = () =>
	screen.getAllByRole('columnheader').map((cell) => cell.textContent);

/** The body of the table: the second group of rows, after the head. */
const body = () => screen.getAllByRole('rowgroup')[1];

const openMenu = async () => {
	await userEvent.click(screen.getByRole('button', { name: 'Columnas' }));

	return screen.getByRole('dialog', { name: 'Columnas' });
};

describe('DataTable as a worklist', () => {
	// hooks
	afterEach(() => {
		cleanup();
		localStorage.clear();
		vi.restoreAllMocks();
	});

	// tests
	test('draws rows of skeleton in its shape on a first load, read by nobody', () => {
		renderTable({
			empty: 'Sin licencias',
			rows: [],
			skeletonRows: 3,
			status: 'loading',
		});

		expect(headers()).toStrictEqual(['Folio', WORKER, 'Días', 'Acciones']);
		// the head and three shapes; only the head is read
		expect(screen.getAllByRole('row', { hidden: true })).toHaveLength(4);
		expect(screen.getAllByRole('row')).toHaveLength(1);
		expect(screen.queryByText('Sin licencias')).not.toBeInTheDocument();
	});

	test('says that it loads, politely, and that it is busy', () => {
		renderTable({ rows: [], status: 'loading' });

		expect(surface()).toHaveAttribute(BUSY);
		expect(surface()).toHaveAttribute('data-status', 'loading');
		expect(screen.getByRole('status')).toHaveTextContent('Cargando');
		// five shapes when it is not told how many
		expect(screen.getAllByRole('row', { hidden: true })).toHaveLength(6);
	});

	test('keeps its rows in place, out of reach, while it reloads', () => {
		renderTable({ status: 'loading' });

		expect(screen.getByText('LM-1001')).toBeInTheDocument();
		expect(screen.getAllByRole('row', { hidden: true })).toHaveLength(5);
		expect(body()).toHaveAttribute('inert');
		// the head stays in reach: a filter of a column keeps the focus
		expect(screen.getAllByRole('rowgroup')[0]).not.toHaveAttribute('inert');
		expect(screen.getByRole('status')).toHaveTextContent('Cargando');
	});

	test('gives its rows back once it has loaded', () => {
		const { rerender } = renderTable({ status: 'loading' });

		rerender(table({ status: 'idle' }));

		expect(body()).not.toHaveAttribute('inert');
		expect(surface()).not.toHaveAttribute(BUSY);
		expect(screen.getByRole('status')).toBeEmptyDOMElement();
	});

	test('shows the error under its head, in the place of its rows', () => {
		renderTable({
			error: 'El servicio de licencias no responde.',
			footer: 'Pie',
			status: 'error',
		});

		// said when assistive technology is idle, not at once: a status, not an alert
		const [, notice] = screen.getAllByRole('status');

		expect(notice).toHaveTextContent(
			'No se pudieron cargar los datos' +
				'El servicio de licencias no responde.',
		);
		expect(screen.queryByRole('alert')).not.toBeInTheDocument();
		expect(headers()).toContain('Folio');
		expect(screen.queryByText('LM-1001')).not.toBeInTheDocument();
		expect(screen.getByText('Pie')).toBeInTheDocument();
	});

	test('retries, its button busy until the load settles', async () => {
		const settle = vi.fn<() => void>();
		const onRetry = vi.fn(
			() =>
				new Promise<void>((resolve) => {
					settle.mockImplementation(resolve);
				}),
		);

		renderTable({ onRetry, status: 'error' });

		const retry = screen.getByRole('button', { name: 'Reintentar' });

		await userEvent.click(retry);

		expect(onRetry).toHaveBeenCalledOnce();
		expect(retry).toHaveAttribute(BUSY, 'true');

		settle();

		await vi.waitFor(() => expect(retry).not.toHaveAttribute(BUSY));
	});

	test('frees its retry when the load fails again', async () => {
		const onRetry = vi.fn(() => Promise.reject(new Error('again')));

		renderTable({ onRetry, status: 'error' });

		const retry = screen.getByRole('button', { name: 'Reintentar' });

		await userEvent.click(retry);

		await vi.waitFor(() => expect(retry).not.toHaveAttribute(BUSY));
		expect(onRetry).toHaveBeenCalledOnce();
	});

	test('has no retry without a way to load again, and takes other texts', () => {
		renderTable({
			labels: { error: 'No se pudo consultar la bandeja' },
			status: 'error',
		});

		expect(
			screen.getByText('No se pudo consultar la bandeja'),
		).toBeInTheDocument();
		expect(
			screen.queryByRole('button', { name: 'Reintentar' }),
		).not.toBeInTheDocument();
	});

	test('has no checkbox unless it is selectable', () => {
		renderTable();

		expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
	});

	test('names the checkbox of each row by its first cell, or by what it is told', () => {
		const { rerender } = renderTable({ selectable: true });

		expect(checkbox(FIRST)).not.toBeChecked();
		expect(checkbox(ALL)).not.toBeChecked();
		expect(screen.getAllByRole('checkbox')).toHaveLength(5);

		rerender(
			table({
				labels: { selectRow: (label) => `Elegir ${label}` },
				selectable: true,
				getRowLabel: (leave) => `la licencia de ${leave.worker}`,
			}),
		);

		expect(checkbox('Elegir la licencia de Ana Pérez')).toBeInTheDocument();
	});

	test('selects a row and shows the bar with the count and its actions', async () => {
		const onSelectedChange = vi.fn();

		renderTable({
			onSelectedChange,
			selectable: true,
			bulkActions: (leaves, ids) => (
				<button type='button'>
					Aprobar {leaves.map((leave) => leave.folio).join('+')}:{' '}
					{ids.length}
				</button>
			),
		});

		await userEvent.click(checkbox(SECOND));

		expect(onSelectedChange).toHaveBeenLastCalledWith([2]);
		expect(checkbox(SECOND)).toBeChecked();
		expect(screen.getByRole('status')).toHaveTextContent('1 seleccionada');
		expect(checkbox(ALL)).toBePartiallyChecked();
		expect(
			screen.getByRole('button', { name: 'Aprobar LM-1002: 1' }),
		).toBeInTheDocument();
	});

	test('counts the selection in the plural and clears it', async () => {
		const onSelectedChange = vi.fn();

		renderTable({ onSelectedChange, selectable: true });

		expect(
			screen.queryByRole('button', { name: 'Quitar selección' }),
		).not.toBeInTheDocument();

		await userEvent.click(checkbox(SECOND));
		await userEvent.click(checkbox(FOURTH));

		expect(screen.getByRole('status')).toHaveTextContent('2 seleccionadas');

		await userEvent.click(
			screen.getByRole('button', { name: 'Quitar selección' }),
		);

		expect(onSelectedChange).toHaveBeenLastCalledWith([]);
		expect(checkbox(SECOND)).not.toBeChecked();
		expect(screen.getByRole('status')).toBeEmptyDOMElement();
	});

	test('toggles a row with Space, as any checkbox', async () => {
		renderTable({ selectable: true });

		await userEvent.tab();
		await userEvent.tab();
		await userEvent.keyboard(' ');

		expect(checkbox(FIRST)).toHaveFocus();
		expect(checkbox(FIRST)).toBeChecked();

		await userEvent.keyboard(' ');

		expect(checkbox(FIRST)).not.toBeChecked();
	});

	test('selects every row it may, and none again, from its header', async () => {
		const onSelectedChange = vi.fn();

		renderTable({
			defaultSelected: [99],
			onSelectedChange,
			selectable: true,
			isRowSelectable: (leave) => leave.id !== 3,
		});

		expect(checkbox(THIRD)).toBeDisabled();

		await userEvent.click(checkbox(ALL));

		// the one of another page stays; the row that cannot be selected is left out
		expect(onSelectedChange).toHaveBeenLastCalledWith([99, 1, 2, 4]);
		expect(checkbox(ALL)).toBeChecked();
		expect(checkbox(ALL)).not.toBePartiallyChecked();

		await userEvent.click(checkbox(ALL));

		expect(onSelectedChange).toHaveBeenLastCalledWith([99]);
	});

	test('selects a range with Shift, in the order the rows are in', async () => {
		const onSelectedChange = vi.fn();
		const user = userEvent.setup();

		renderTable({
			onSelectedChange,
			selectable: true,
			isRowSelectable: (leave) => leave.id !== 2,
		});

		await user.click(checkbox(FIRST));
		await user.keyboard('{Shift>}');
		await user.click(checkbox(FOURTH));

		expect(onSelectedChange).toHaveBeenLastCalledWith([1, 3, 4]);

		// and takes a range away the same way
		await user.click(checkbox(THIRD));
		await user.keyboard('{/Shift}');

		expect(onSelectedChange).toHaveBeenLastCalledWith([1]);
	});

	test('keeps the selection by id through another order and other rows', async () => {
		const { rerender } = renderTable({ selectable: true });

		await userEvent.click(checkbox(FIRST));
		rerender(table({ rows: LEAVES.toReversed(), selectable: true }));

		expect(checkbox(FIRST)).toBeChecked();

		// another page: the row is not there, and still counted
		rerender(table({ rows: LEAVES.slice(2), selectable: true }));

		expect(screen.getByRole('status')).toHaveTextContent('1 seleccionada');
		expect(checkbox(ALL)).not.toBeChecked();
		expect(checkbox(ALL)).not.toBePartiallyChecked();

		rerender(table({ selectable: true }));

		expect(checkbox(FIRST)).toBeChecked();
	});

	test('shows what it is told when the selection is controlled', async () => {
		const onSelectedChange = vi.fn();

		renderTable({ onSelectedChange, selectable: true, selected: [3] });

		await userEvent.click(checkbox(FIRST));

		expect(onSelectedChange).toHaveBeenLastCalledWith([3, 1]);
		expect(checkbox(FIRST)).not.toBeChecked();
		expect(checkbox(THIRD)).toBeChecked();
	});

	test('does not open the row when its checkbox is pressed', async () => {
		const onRowOpen = vi.fn();

		renderTable({ onRowOpen, selectable: true });
		await userEvent.click(checkbox(FIRST));

		expect(onRowOpen).not.toHaveBeenCalled();
		expect(checkbox(FIRST)).toBeChecked();
	});

	test('has no way to select while it loads for the first time', () => {
		renderTable({ rows: [], selectable: true, status: 'loading' });

		expect(checkbox(ALL)).toBeDisabled();
		expect(screen.getAllByRole('checkbox')).toHaveLength(1);
	});

	test('draws again only the row that is selected, not every row', async () => {
		const cell = vi.fn((leave: Leave) => leave.folio);
		const columns: DataTableColumn<Leave>[] = [
			{ id: 'folio', cell, header: 'Folio' },
			{ id: 'worker', header: WORKER, cell: (leave) => leave.worker },
		];
		const rows = Array.from({ length: 50 }, (_, index) => ({
			id: index + 1,
			days: index,
			folio: `LM-${index + 1}`,
			worker: `Persona ${index + 1}`,
		}));

		renderTable({ columns, rows, selectable: true });

		expect(cell).toHaveBeenCalledTimes(50);

		cell.mockClear();
		await userEvent.click(checkbox('Seleccionar LM-7'));

		expect(cell).toHaveBeenCalledTimes(1);

		cell.mockClear();
		await userEvent.click(checkbox('Seleccionar LM-9'));

		expect(cell).toHaveBeenCalledTimes(1);

		// all of them: the 48 that change, not the two already selected
		cell.mockClear();
		await userEvent.click(checkbox(ALL));

		expect(cell).toHaveBeenCalledTimes(48);
	});

	test('has no column menu unless it is asked for', () => {
		renderTable({ toolbar: 'Acciones' });

		expect(
			screen.queryByRole('button', { name: 'Columnas' }),
		).not.toBeInTheDocument();
	});

	test('lists the columns that can hide, a title that is not a text by its text', async () => {
		renderTable({ columnMenu: true });

		const menu = await openMenu();

		expect(within(menu).getAllByRole('checkbox')).toHaveLength(3);
		expect(
			within(menu).getByRole('checkbox', { name: 'Días' }),
		).toBeChecked();
		expect(
			within(menu).getByRole('group', { name: 'Columnas' }),
		).toBeInTheDocument();
	});

	test('hides a column and shows it again', async () => {
		const onHiddenColumnsChange = vi.fn();

		renderTable({ columnMenu: true, onHiddenColumnsChange });

		const worker = within(await openMenu()).getByRole('checkbox', {
			name: WORKER,
		});

		await userEvent.click(worker);

		expect(onHiddenColumnsChange).toHaveBeenLastCalledWith(['worker']);
		expect(headers()).toStrictEqual(['Folio', 'Días', 'Acciones']);
		expect(screen.queryByText('Ana Pérez')).not.toBeInTheDocument();

		await userEvent.click(worker);

		expect(onHiddenColumnsChange).toHaveBeenLastCalledWith([]);
		expect(screen.getByText('Ana Pérez')).toBeInTheDocument();
	});

	test('keeps one column at least', async () => {
		renderTable({
			columnMenu: true,
			columns: COLUMNS.slice(0, 2),
			defaultHiddenColumns: ['worker'],
		});

		const menu = await openMenu();

		expect(
			within(menu).getByRole('checkbox', { name: 'Folio' }),
		).toBeDisabled();
		expect(
			within(menu).getByRole('checkbox', { name: WORKER }),
		).toBeEnabled();
	});

	test('opens the row from the first column in sight', async () => {
		const onRowOpen = vi.fn();

		renderTable({ hiddenColumns: ['folio'], onRowOpen, selectable: true });
		await userEvent.click(
			screen.getByRole('button', { name: 'Ana Pérez' }),
		);

		expect(onRowOpen).toHaveBeenCalledExactlyOnceWith(LEAVES[0]);
		// and names its checkbox by it
		expect(checkbox('Seleccionar Ana Pérez')).toBeInTheDocument();
	});

	test('chooses the density, its own or its parent’s', async () => {
		const onDensityChange = vi.fn();
		const { rerender } = renderTable({
			columnMenu: true,
			onDensityChange,
		});

		expect(surface()).toHaveAttribute(DENSITY, 'comfortable');

		await userEvent.click(
			within(await openMenu()).getByRole('radio', { name: COMPACT }),
		);

		expect(onDensityChange).toHaveBeenLastCalledWith('compact');
		expect(surface()).toHaveAttribute(DENSITY, 'compact');

		rerender(table({ columnMenu: true, density: 'comfortable' }));

		expect(surface()).toHaveAttribute(DENSITY, 'comfortable');
	});

	test('remembers the columns and the density under its storage key', async () => {
		const { unmount } = renderTable({
			columnMenu: true,
			storageKey: VIEW_KEY,
		});
		const menu = await openMenu();

		await userEvent.click(
			within(menu).getByRole('checkbox', { name: 'Días' }),
		);
		await userEvent.click(
			within(menu).getByRole('radio', { name: COMPACT }),
		);

		expect(JSON.parse(localStorage.getItem(VIEW_KEY) ?? '')).toStrictEqual({
			density: 'compact',
			hidden: ['days'],
		});

		unmount();
		renderTable({ columnMenu: true, storageKey: VIEW_KEY });

		expect(headers()).toStrictEqual(['Folio', WORKER, 'Acciones']);
		expect(surface()).toHaveAttribute(DENSITY, 'compact');
	});

	test('starts with its defaults when what was stored is not a view', () => {
		localStorage.setItem(VIEW_KEY, '{"hidden":"days"');

		renderTable({ defaultDensity: 'compact', storageKey: VIEW_KEY });

		expect(headers()).toHaveLength(4);
		expect(surface()).toHaveAttribute(DENSITY, 'compact');
	});

	test('works without remembering when storage is blocked', async () => {
		vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
			throw new Error('blocked');
		});
		vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
			throw new Error('blocked');
		});

		renderTable({
			columnMenu: true,
			defaultHiddenColumns: ['days'],
			storageKey: VIEW_KEY,
		});

		expect(headers()).toHaveLength(3);

		await userEvent.click(
			within(await openMenu()).getByRole('checkbox', { name: 'Días' }),
		);

		expect(headers()).toHaveLength(4);
	});
});
