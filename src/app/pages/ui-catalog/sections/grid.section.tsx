import {
	Button,
	EditableGrid,
	type EditableGridColumn,
	type EditableGridInputRow,
	type EditableGridLookup,
	formatNumber,
	toast,
	useEditableGrid,
	useLocale,
} from '#libs/ui-core';
import { useState } from 'react';
import { DEMO_ITEMS, DEMO_STORES } from '../catalog.fixture.ts';
import { Example } from '../components/example/Example.tsx';
import styles from './grid.section.module.css';

type OrderKey = 'code' | 'note' | 'order' | 'quantity' | 'store';

/** How long the demo store takes to answer, in ms. */
const LATENCY = 350;

const wait = (ms: number) =>
	new Promise<void>((resolve) => {
		setTimeout(resolve, ms);
	});

const fold = (text: string) => text.trim().toLowerCase();

const findItem = (code: string) =>
	DEMO_ITEMS.find((item) => item.code === code);

const COLUMNS: readonly EditableGridColumn<OrderKey>[] = [
	{
		inherit: true,
		key: 'order',
		placeholder: 'SO-0000…',
		title: 'Order',
		width: '8rem',
	},
	{
		key: 'code',
		placeholder: '200300 or BUNDLE',
		title: 'Code or bundle',
		width: '11.5rem',
		suggest: {
			minLength: 2,
			search: async (text) => {
				await wait(LATENCY / 2);

				return DEMO_ITEMS.filter(
					({ code, name }) =>
						code.startsWith(text) ||
						fold(name).includes(fold(text)),
				).map(({ code, name }) => ({
					detail: name,
					lookup: name,
					value: code,
				}));
			},
		},
	},
	{
		key: 'quantity',
		numeric: true,
		placeholder: '1',
		title: 'Quantity',
		width: '5.5rem',
	},
	{
		key: 'store',
		options: DEMO_STORES,
		title: 'Store',
		width: '7rem',
		transform: (value) => value.toUpperCase(),
	},
	// no width: it takes what the others leave
	{ key: 'note', title: 'Note' },
];

const LOOKUP: EditableGridLookup<OrderKey> = {
	column: 'code',
	title: 'Description',
	// wide enough to read the name of an item
	width: '13rem',
	accepts: (value) => /^\d+$/u.test(value),
	describe: (row) =>
		fold(row.code).startsWith('bundle')
			? {
					badge: { text: 'Bundle', tone: 'brand' },
					state: 'custom',
					text: 'Every item of the bundle is added',
				}
			: undefined,
	resolve: async (code) => {
		await wait(LATENCY);

		return findItem(code)?.name ?? null;
	},
};

const FIRST_ROWS: readonly EditableGridInputRow<OrderKey>[] = [
	{ code: '200300', order: 'SO-0004888', quantity: 2, store: 'NORTH' },
	{ code: '200307', quantity: 1 },
	{ code: 'BUNDLE BASIC', quantity: 1 },
	{ code: '999999', quantity: 3, store: 'WEST' },
];

/** Many rows, as a sheet read from a file would give them. */
const manyRows = (count: number): EditableGridInputRow<OrderKey>[] =>
	Array.from({ length: count }, (_, index) => ({
		code: DEMO_ITEMS[index % DEMO_ITEMS.length].code,
		order: `SO-${String(4888 + Math.floor(index / 25)).padStart(7, '0')}`,
		quantity: 1 + (index % 9),
		store: DEMO_STORES[index % DEMO_STORES.length],
	}));

const OrderGrid = () => {
	const { locale } = useLocale();
	const grid = useEditableGrid<OrderKey>();
	const [count, setCount] = useState(FIRST_ROWS.length);

	const check = () => {
		const wrong = grid
			.getRows()
			.filter(({ quantity }) => !/^[1-9]\d*$/u.test(quantity))
			.map(({ gridRow }) => ({
				message: 'The quantity must be a number greater than zero',
				row: gridRow,
			}));

		grid.markErrors(wrong);
		toast(
			wrong.length === 0
				? 'Every row is valid'
				: 'Some rows have an error',
			{ tone: wrong.length === 0 ? 'success' : 'warning' },
		);
	};

	return (
		<div className={styles.stack}>
			<div className={styles.actions}>
				<Button onClick={check} size='sm' variant='outlined'>
					Check quantities
				</Button>
				<Button
					onClick={() => {
						grid.fill('store', 'SOUTH');
					}}
					size='sm'
					variant='ghost'
				>
					Store SOUTH in every row
				</Button>
				<span className={styles.count} role='status'>
					{formatNumber(count, locale)} with data
				</span>
			</div>

			<EditableGrid
				columns={COLUMNS}
				defaultRows={FIRST_ROWS}
				grid={grid}
				help='Copy cells in a spreadsheet and paste them here (Ctrl+V). A right click opens the actions of the selection.'
				label='Items of the order'
				lookup={LOOKUP}
				onChange={() => {
					setCount(grid.count());
				}}
			/>
		</div>
	);
};

const SIZES = [5000, 20_000] as const;

const LargeGrid = () => {
	const { locale } = useLocale();
	const grid = useEditableGrid<OrderKey>();
	const [rows] = useState(() => manyRows(SIZES[0]));

	return (
		<div className={styles.stack}>
			<div className={styles.actions}>
				{SIZES.map((size) => (
					<Button
						key={size}
						onClick={() => {
							grid.setRows(manyRows(size));
						}}
						size='sm'
						variant='outlined'
					>
						Load {formatNumber(size, locale)} rows
					</Button>
				))}
			</div>

			<EditableGrid
				columns={COLUMNS}
				defaultRows={rows}
				grid={grid}
				label='A load of many rows'
				lookup={LOOKUP}
				maxRows={SIZES[1]}
			/>
		</div>
	);
};

/**
 * The editable grid of the kit.
 *
 * @returns section
 */
export const GridSection = () => (
	<>
		<Example
			layout='stack'
			note='Rows to type or to paste from a spreadsheet. Enter and the arrows move as in one; cells are selected with a drag, Shift or the titles; Ctrl+Z undoes. “Order” takes the one of the row above, “Code or bundle” suggests while it is typed and its description is looked up by itself.'
			title='EditableGrid'
		>
			<OrderGrid />
		</Example>

		<Example
			layout='stack'
			note='Over a hundred rows, only the ones in sight are in the page: the grid stays quick with thousands. The row with the focus never leaves the page.'
			title='EditableGrid with thousands of rows'
		>
			<LargeGrid />
		</Example>
	</>
);
