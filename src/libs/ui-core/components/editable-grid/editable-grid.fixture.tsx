import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { useEffect } from 'react';
import { UiProvider } from '../../theme/Ui.provider.tsx';
import {
	type EditableGridController,
	useEditableGrid,
} from './editable-grid.hook.ts';
import {
	EditableGrid,
	type EditableGridColumn,
	type EditableGridProps,
} from './EditableGrid.tsx';

export type Key = 'code' | 'location' | 'order' | 'quantity';

/** The columns of the specs: one that inherits, a plain one, figures and options. */
export const COLUMNS: readonly EditableGridColumn<Key>[] = [
	{ inherit: true, key: 'order', placeholder: 'P-0000…', title: 'Pedido' },
	{ key: 'code', placeholder: '200326', title: 'Código' },
	{ key: 'quantity', numeric: true, title: 'Cantidad' },
	{
		key: 'location',
		options: ['LOC01', 'LOC02'],
		title: 'Local',
		transform: (value) => value.toUpperCase(),
	},
];

type Options = Partial<EditableGridProps<Key>>;

const Harness = ({
	onReady,
	...props
}: Options & { onReady: (grid: EditableGridController<Key>) => void }) => {
	const grid = useEditableGrid<Key>();

	useEffect(() => {
		onReady(grid);
	}, [grid, onReady]);

	return (
		<UiProvider>
			<EditableGrid
				columns={COLUMNS}
				grid={grid}
				label='Artículos'
				{...props}
			/>
		</UiProvider>
	);
};

const rowsOf = (table: HTMLElement) => [
	...table.querySelectorAll<HTMLElement>('tr[data-index]'),
];

/**
 * Renders a grid inside what it needs, and gives what a spec reads of it. Rows are
 * counted as the person sees them: from 1.
 *
 * @param props - the props of the grid, over the ones of the specs
 *
 * @returns the grid, its controller and how to reach its cells
 */
export const renderGrid = (props: Options = {}) => {
	const ready: { grid?: EditableGridController<Key> } = {};
	const view = render(
		<Harness
			onReady={(grid) => {
				ready.grid = grid;
			}}
			{...props}
		/>,
	);
	const table = screen.getByRole('grid', {
		name: props.label ?? 'Artículos',
	});
	const row = (number: number) =>
		table.querySelector<HTMLElement>(`tr[data-index="${number - 1}"]`);

	const count = (selector: string) => table.querySelectorAll(selector).length;

	return {
		...view,
		grid: ready.grid as EditableGridController<Key>,
		/** The body of the table: it says whether several cells are selected. */
		body: table.querySelector('tbody') as HTMLElement,
		/** The element that scrolls. */
		frame: table.parentElement as HTMLElement,
		/** The head of the table. */
		head: table.querySelector('thead') as HTMLElement,
		row,
		table,
		/** How many cells a drag of the fill handle would fill. */
		previews: () => count('td[data-preview]'),
		/** The rows in the page, in their order. */
		rows: () => rowsOf(table),
		/** The cell of the table a control is in: what the selection draws. */
		td: (control: HTMLElement) => control.closest('td') as HTMLElement,
		/** The cell of a column in a row. */
		cell: <Control extends HTMLElement = HTMLInputElement>(
			number: number,
			title: string,
		) =>
			within(table).getByLabelText<Control>(`${title}, fila ${number}`, {
				exact: true,
			}),
		/** The rows in the page, by their number. */
		drawn: () =>
			rowsOf(table).map((item) => Number(item.dataset.index) + 1),
		/** The room of the rows that are not in the page: the height of each gap. */
		gaps: () =>
			[...table.querySelectorAll<HTMLElement>('tr[aria-hidden] td')].map(
				(gap) => gap.style.height,
			),
		/** The handle at the corner of the selection. */
		handle: () =>
			view.container.querySelector<HTMLElement>(
				'[title^="Arrastre para rellenar"]',
			) as HTMLElement,
		/** The title of a column, by its key. */
		headOf: (key: Key) =>
			table.querySelector<HTMLElement>(
				`th[data-column="${key}"]`,
			) as HTMLElement,
		/** The lookup cell of a row. */
		lookup: (number: number) =>
			row(number)?.querySelector<HTMLElement>('[data-state]') ?? null,
		/** The cells drawn as selected: `row:column` of each. */
		selected: () =>
			[
				...table.querySelectorAll<HTMLElement>(
					'td[aria-selected="true"] [data-column]',
				),
			].map(
				(control) =>
					`${Number(control.dataset.row) + 1}:${control.dataset.column}`,
			),
	};
};

/**
 * Types a text in a cell and leaves it: the cell is confirmed.
 *
 * @param control - the cell
 * @param value - the text
 */
export const type = (control: HTMLElement, value: string) => {
	fireEvent.input(control, { target: { value } });
	fireEvent.blur(control);
};

/**
 * Pastes a text in a cell.
 *
 * @param control - the cell
 * @param text - what the clipboard holds
 *
 * @returns whether the grid took the paste (the browser did not)
 */
export const paste = (control: HTMLElement, text: string) =>
	!fireEvent.paste(control, { clipboardData: { getData: () => text } });

/**
 * Copies or cuts from a cell.
 *
 * @param control - the cell
 * @param kind - copy or cut
 *
 * @returns what the clipboard took, or nothing when the browser took it
 */
export const take = (control: HTMLElement, kind: 'copy' | 'cut' = 'copy') => {
	let taken: string | undefined;

	fireEvent[kind](control, {
		clipboardData: {
			setData: (_: string, text: string) => {
				taken = text;
			},
		},
	});

	return taken;
};

/**
 * Presses a key in a cell.
 *
 * @param control - the cell
 * @param key - the key
 * @param modifiers - Shift, Ctrl…
 *
 * @returns whether the grid took the key
 */
export const press = (
	control: HTMLElement,
	key: string,
	modifiers: { ctrlKey?: boolean; shiftKey?: boolean } = {},
) => !fireEvent.keyDown(control, { key, ...modifiers });

/**
 * Gives the focus to a cell.
 *
 * @param control - the cell
 */
export const focus = (control: HTMLElement) => {
	act(() => {
		control.focus();
	});
};

/** Lets what was promised settle: a few turns of the microtask queue. */
export const settle = async () => {
	await act(async () => {
		for (let turn = 0; turn < 8; turn++) await Promise.resolve();
	});
};
