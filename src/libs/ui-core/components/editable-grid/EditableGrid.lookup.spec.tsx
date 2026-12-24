import {
	act,
	cleanup,
	fireEvent,
	screen,
	within,
} from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { hintOf } from '../../__mocks__/hint.mock.ts';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { dismissToast } from '../toast/toast.store.ts';
import {
	type Key,
	paste,
	renderGrid,
	settle,
	type,
} from './editable-grid.fixture.tsx';
import { type EditableGridLookup } from './EditableGrid.tsx';

type Resolve = EditableGridLookup<Key>['resolve'];

const withLookup = (
	resolve: Resolve,
	extra: Partial<EditableGridLookup<Key>> = {},
) =>
	renderGrid({
		emptyRows: 3,
		lookup: {
			column: 'code',
			resolve,
			title: 'Descripción',
			accepts: (value) => /^\d+$/u.test(value),
			describe: (row) =>
				row.code === 'kit basico'
					? { badge: { text: 'Kit' }, text: 'KIT BÁSICO' }
					: undefined,
			...extra,
		},
	});

/** The column the lookup describes. */
const CODE = 'Código';

/** Where the lookup cell says how its value is. */
const STATE = 'data-state';

inChile();

describe('EditableGrid lookup', () => {
	// hooks
	afterEach(() => {
		cleanup();
		dismissToast();
	});

	// tests
	test('puts its column after the one it describes', () => {
		const { table } = withLookup(() => Promise.resolve(null));

		expect(
			within(table)
				.getAllByRole('columnheader')
				.slice(1, 4)
				.map((head) => head.textContent),
		).toStrictEqual(['Pedido', 'Código', 'Descripción']);
	});

	test('puts its column after another one, as wide as it is told', () => {
		const { table } = withLookup(() => Promise.resolve(null), {
			after: 'quantity',
			width: '200px',
		});
		const heads = within(table).getAllByRole('columnheader');

		expect(heads.slice(2, 5).map((head) => head.textContent)).toStrictEqual(
			['Código', 'Cantidad', 'Descripción'],
		);
		expect(heads[4]).toHaveStyle({ width: '200px' });
	});

	test('says it is searching while a value is asked, without a live region per row', async () => {
		const { cell, lookup, table } = withLookup(() =>
			Promise.resolve('Gasa'),
		);

		type(cell(1, CODE), '200326');

		expect(lookup(1)).toHaveAttribute(STATE, 'searching');
		expect(lookup(1)).toHaveTextContent('Buscando…');
		expect(within(table).queryByRole('status')).not.toBeInTheDocument();

		await settle();

		expect(lookup(1)).toHaveAttribute(STATE, 'found');
		expect(lookup(1)).toHaveTextContent('Gasa');
	});

	test('says a text it cuts whole in its tooltip, and what its trash does', async () => {
		const { cell, lookup } = withLookup(() => Promise.resolve('Gasa'));

		type(cell(1, CODE), '200326');
		await settle();

		expect(hintOf(lookup(1)!)).toBe('Gasa');
		expect(lookup(1)).not.toHaveAttribute('title');

		const [trash] = screen.getAllByRole('button', { name: /^Quitar/u });

		expect(hintOf(trash!)).toBe('Quitar fila 1');
		expect(trash).not.toHaveAttribute('title');
	});

	test('says what a value is or that nothing has it, asking once per value', async () => {
		const ask = vi.fn<Resolve>((code) =>
			Promise.resolve(code === '200326' ? 'Gasa' : null),
		);
		const { cell, lookup } = withLookup(ask);

		type(cell(1, CODE), '200326');
		await settle();
		type(cell(2, CODE), '200326');
		type(cell(3, CODE), '200999');
		await settle();

		expect(lookup(2)).toHaveTextContent('Gasa');
		expect(lookup(3)).toHaveAttribute(STATE, 'missing');
		expect(lookup(3)).toHaveTextContent('No existe');
		expect(ask).toHaveBeenCalledTimes(2);
	});

	test('says a lookup failed, and asks again when the cell is confirmed', async () => {
		const resolve = vi
			.fn<Resolve>()
			.mockRejectedValueOnce(new Error('Sin conexión'))
			.mockResolvedValue('Sutura');
		const { cell, lookup } = withLookup(resolve);

		type(cell(1, CODE), '300500');
		await settle();

		expect(lookup(1)).toHaveAttribute(STATE, 'failed');
		expect(lookup(1)).toHaveTextContent('No se pudo consultar');

		type(cell(1, CODE), '300500 ');
		type(cell(1, CODE), '300500');
		await settle();

		expect(lookup(1)).toHaveTextContent('Sutura');
	});

	test('shows what the row has now when it changes to a value already known, or described', async () => {
		const names: Record<string, string> = {
			200_326: 'Gasa',
			200_327: 'Gasa de ojo',
		};
		const { cell, lookup } = withLookup((code) =>
			Promise.resolve(names[code]),
		);

		type(cell(1, CODE), '200326');
		type(cell(2, CODE), '200327');
		await settle();
		type(cell(2, CODE), '200326');

		expect(lookup(2)).toHaveTextContent('Gasa');

		type(cell(2, CODE), 'kit basico');

		expect(lookup(2)).toHaveTextContent('KitKIT BÁSICO');
		expect(lookup(2)).toHaveAttribute(STATE, 'custom');

		type(cell(2, CODE), 'abc');

		// not worth asking: nothing to say
		expect(lookup(2)).toHaveAttribute(STATE, 'none');

		type(cell(2, CODE), '');

		expect(lookup(2)).toHaveAttribute(STATE, 'none');
	});

	test('still says what the row had while its value is being typed', async () => {
		const resolve = vi.fn<Resolve>((code) => Promise.resolve(`M${code}`));
		const { cell, lookup } = withLookup(resolve);
		const code = cell(1, CODE);

		type(code, '200326');
		await settle();
		// typed, not confirmed: half a code is not asked
		fireEvent.input(code, { target: { value: '2003' } });
		await settle();

		expect(lookup(1)).toHaveTextContent('M200326');
		expect(resolve).toHaveBeenCalledOnce();

		fireEvent.blur(code);
		await settle();

		expect(lookup(1)).toHaveTextContent('M2003');
	});

	test('looks up a few at a time, and skips what left the grid while it waited', async () => {
		let running = 0;
		let most = 0;
		const done: (() => void)[] = [];
		const ask = vi.fn<Resolve>(
			(code) =>
				new Promise((resolve) => {
					running++;
					most = Math.max(most, running);
					done.push(() => {
						running--;
						resolve(code);
					});
				}),
		);
		const { grid, cell } = withLookup(ask, { concurrency: 2 });

		paste(cell(1, CODE), '1\n2\n3\n4\n');
		await settle();

		expect(ask).toHaveBeenCalledTimes(2);

		act(() => {
			grid.setRows([]);
		});

		while (done.length > 0) {
			done.shift()?.();
			await settle();
		}

		expect(most).toBe(2);
		// 3 and 4 were no longer in the grid when their turn came
		expect(ask).toHaveBeenCalledTimes(2);
	});

	test('asks only for the rows that are in the page', async () => {
		const resolve = vi.fn<Resolve>((code) => Promise.resolve(`M${code}`));

		withLookup(resolve, { concurrency: 500 });

		act(() => {
			screen.getByLabelText(`${CODE}, fila 1`).focus();
		});
		paste(
			screen.getByLabelText(`${CODE}, fila 1`),
			Array.from({ length: 300 }, (_, index) => 1000 + index).join('\n'),
		);
		await settle();

		// 300 values pasted: only the ones drawn were asked
		expect(resolve.mock.calls.length).toBeLessThan(100);
		expect(resolve).toHaveBeenCalledWith('1000');
	});
});
