import { act, cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { mockResizeObserver } from '../../__mocks__/resize-observer.mock.ts';
import { FilterBar, type FilterBarProps } from './FilterBar.tsx';

inChile();

const SEARCH = { name: 'Buscar' };
const STATE = { name: 'Estado' };
const APPLY = { name: 'Aplicar' };
const EXPANDED = 'aria-expanded';

/** Renders the bar in a place of `width` px (happy-dom lays nothing out). */
const renderBar = (width: number, props: Partial<FilterBarProps> = {}) => {
	const applied: Record<string, FormDataEntryValue>[] = [];
	const sizes = mockResizeObserver();
	const box = { width };

	vi.spyOn(
		HTMLFormElement.prototype,
		'getBoundingClientRect',
	).mockImplementation(() => ({ width: box.width }) as DOMRect);

	render(
		<FilterBar
			aria-label='Filtros de licencias'
			onSubmit={(data) => applied.push(Object.fromEntries(data))}
			{...props}
		>
			<input aria-label='Buscar' name='q' type='search' />
			<select aria-label='Estado' defaultValue='' name='state'>
				<option value=''>Todos</option>
				<option value='pending'>Pendientes</option>
			</select>
			<button type='reset'>Limpiar todo</button>
		</FilterBar>,
	);
	act(() => sizes.resize());

	return {
		applied,
		resize: (next: number) => {
			box.width = next;
			act(() => sizes.resize());
		},
	};
};

const opener = (name = 'Filtros') => screen.getByRole('button', { name });

const open = async () => {
	await userEvent.click(opener());

	return screen.getByRole('dialog', { name: 'Filtros' });
};

const closed = () =>
	vi.waitFor(() =>
		expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
	);

/** The search fields of the page, those out of sight too: the field must be there once. */
const searches = () =>
	screen.getAllByRole<HTMLInputElement>('searchbox', { hidden: true });

describe('FilterBar in a narrow place', () => {
	// hooks
	afterEach(() => {
		cleanup();
		vi.restoreAllMocks();
	});

	// tests
	test('shows its fields as ever where it is wide', () => {
		renderBar(900, { activeCount: 2 });

		expect(screen.getByRole('searchbox', SEARCH)).toBeVisible();
		expect(
			screen.queryByRole('button', { name: /Filtros/v }),
		).not.toBeInTheDocument();
		expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
		expect(screen.getByRole('search')).not.toHaveAttribute('data-folded');
	});

	test('folds its fields behind one button that counts the active filters', () => {
		renderBar(390, { activeCount: 2 });

		const button = opener('Filtros (2)');

		expect(button).toHaveAttribute('aria-haspopup', 'dialog');
		expect(button).toHaveAttribute(EXPANDED, 'false');
		expect(button).toHaveAccessibleDescription('2 filtros activos');
		// the fields are out of sight, and still fields of the form
		expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
		expect(searches()).toHaveLength(1);
	});

	test('says nothing of a count when no filter is active, and one in the singular', () => {
		renderBar(390, { activeCount: 0 });

		expect(opener()).not.toHaveAccessibleDescription();

		cleanup();
		vi.restoreAllMocks();
		renderBar(390, { activeCount: 1 });

		expect(opener('Filtros (1)')).toHaveAccessibleDescription(
			'1 filtro activo',
		);
	});

	test('opens a drawer with the same fields, moved and not drawn twice', async () => {
		renderBar(390);

		const drawer = await open();

		expect(opener()).toHaveAttribute(EXPANDED, 'true');
		expect(
			within(drawer).getByRole('searchbox', SEARCH),
		).toBeInTheDocument();
		expect(within(drawer).getByRole('combobox', STATE)).toBeInTheDocument();
		expect(searches()).toHaveLength(1);
		expect(screen.getAllByRole('combobox', { hidden: true })).toHaveLength(
			1,
		);
	});

	test('applies from the drawer and closes it, its fields keeping what was typed', async () => {
		const { applied } = renderBar(390);
		const drawer = await open();

		await userEvent.type(
			within(drawer).getByRole('searchbox', SEARCH),
			'LM-10',
		);
		await userEvent.selectOptions(
			within(drawer).getByRole('combobox', STATE),
			'pending',
		);

		expect(applied).toHaveLength(0);

		await userEvent.click(within(drawer).getByRole('button', APPLY));
		await closed();

		expect(applied).toStrictEqual([{ q: 'LM-10', state: 'pending' }]);
		// closed, the field was never unmounted
		expect(searches()[0]).toHaveValue('LM-10');

		const again = await open();

		expect(within(again).getByRole('searchbox', SEARCH)).toHaveValue(
			'LM-10',
		);
	});

	test('applies with Enter in a field of the drawer, and closes', async () => {
		const { applied } = renderBar(390);
		const drawer = await open();

		await userEvent.type(
			within(drawer).getByRole('searchbox', SEARCH),
			'Soto{Enter}',
		);
		await closed();

		expect(applied).toStrictEqual([{ q: 'Soto', state: '' }]);
	});

	test('clears the fields from the drawer, which stays open', async () => {
		const { applied } = renderBar(390);
		const drawer = await open();
		const search = within(drawer).getByRole('searchbox', SEARCH);

		await userEvent.type(search, 'LM');
		await userEvent.click(
			within(drawer).getByRole('button', { name: 'Limpiar' }),
		);

		expect(search).toHaveValue('');
		expect(applied).toHaveLength(0);
		expect(screen.getByRole('dialog')).toBeInTheDocument();
	});

	test('keeps applying by itself inside the drawer, without closing it', async () => {
		const { applied } = renderBar(390, { autoSubmit: true });
		const drawer = await open();

		await userEvent.selectOptions(
			within(drawer).getByRole('combobox', STATE),
			'pending',
		);

		expect(applied).toStrictEqual([{ q: '', state: 'pending' }]);
		expect(screen.getByRole('dialog')).toBeInTheDocument();

		// nothing new to apply: «Aplicar» only closes
		await userEvent.click(within(drawer).getByRole('button', APPLY));
		await closed();

		expect(applied).toHaveLength(1);
	});

	test('stays open on a filter that is not right, and says so', async () => {
		const { applied } = renderBar(390);
		const drawer = await open();
		const report = vi.spyOn(HTMLFormElement.prototype, 'reportValidity');

		within(drawer)
			.getByRole<HTMLInputElement>('searchbox', SEARCH)
			.setCustomValidity('Escriba al menos 3 letras');
		await userEvent.click(within(drawer).getByRole('button', APPLY));

		expect(report).toHaveBeenCalledOnce();
		expect(applied).toHaveLength(0);
		expect(screen.getByRole('dialog')).toBeInTheDocument();
	});

	test('unfolds with what was typed when its place gets wide, and folds again', async () => {
		const { resize } = renderBar(390);
		const drawer = await open();

		await userEvent.type(
			within(drawer).getByRole('searchbox', SEARCH),
			'Rojas',
		);
		resize(900);
		await closed();

		expect(
			screen.queryByRole('button', { name: 'Filtros' }),
		).not.toBeInTheDocument();
		expect(screen.getByRole('searchbox', SEARCH)).toHaveValue('Rojas');

		resize(390);

		expect(opener()).toHaveAttribute(EXPANDED, 'false');
		expect(searches()[0]).toHaveValue('Rojas');
	});

	test('never folds when it is told not to, nor before it has a width', () => {
		renderBar(390, { foldBelow: 0 });

		expect(screen.getByRole('searchbox', SEARCH)).toBeVisible();

		cleanup();
		vi.restoreAllMocks();
		// a hidden tab: no width yet, nothing to decide
		renderBar(0);

		expect(screen.getByRole('searchbox', SEARCH)).toBeVisible();
	});

	test('folds under the width it is told', () => {
		renderBar(700, { foldBelow: 720 });

		expect(opener()).toBeInTheDocument();
	});

	test('takes other texts', async () => {
		renderBar(390, {
			activeCount: 3,
			labels: {
				active: ['{count} criterio', '{count} criterios'],
				apply: 'Ver resultados',
				clear: 'Borrar',
				title: 'Criterios',
				open: (count) => `Criterios: ${count}`,
			},
		});

		const button = opener('Criterios: 3');

		await userEvent.click(button);

		const drawer = screen.getByRole('dialog', { name: 'Criterios' });

		expect(button).toHaveAccessibleDescription('3 criterios');
		expect(
			within(drawer).getByRole('button', { name: 'Ver resultados' }),
		).toBeInTheDocument();
		expect(
			within(drawer).getByRole('button', { name: 'Borrar' }),
		).toBeInTheDocument();
	});
});
