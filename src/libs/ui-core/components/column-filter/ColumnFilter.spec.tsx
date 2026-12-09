import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { ColumnFilter, type ColumnFilterProps } from './ColumnFilter.tsx';

inChile();

const STATES = ['Abierta', 'Cerrada', 'En revisión'];
const SELECT_ALL = 'Seleccionar todo';

const trigger = () => screen.getByRole('button', { name: 'Filtrar Estado' });
const panel = () => screen.getByRole('dialog', { name: 'Filtrar Estado' });
const box = (name: string) => screen.getByRole('checkbox', { name });
const button = (name: string) => within(panel()).getByRole('button', { name });

const renderFilter = (props: Partial<ColumnFilterProps> = {}) => {
	const onValueChange = vi.fn();

	render(
		<ColumnFilter
			data-testid='column-filter'
			label='Estado'
			onValueChange={onValueChange}
			options={STATES}
			value={[]}
			{...props}
		/>,
	);

	return onValueChange;
};

/** A filter whose parent keeps what it applies. */
const Controlled = () => {
	const [value, setValue] = useState<string[]>([]);

	return (
		<>
			<ColumnFilter
				label='Estado'
				onValueChange={setValue}
				options={STATES}
				value={value}
			/>
			<output>{value.join(', ')}</output>
		</>
	);
};

describe(ColumnFilter, () => {
	// hooks
	afterEach(cleanup);

	// tests
	test('is a button that opens a dialog, nothing filtered at first', () => {
		renderFilter();

		expect(trigger()).toHaveAttribute('aria-haspopup', 'dialog');
		expect(trigger()).toHaveAttribute('aria-expanded', 'false');
		expect(screen.getByTestId('column-filter')).not.toHaveAttribute(
			'data-active',
		);
	});

	test('opens with every value checked while nothing is filtered', async () => {
		renderFilter();

		await userEvent.click(trigger());

		expect(screen.getByRole('searchbox', { name: 'Buscar' })).toHaveFocus();
		expect(box(SELECT_ALL)).toBeChecked();
		for (const state of STATES) expect(box(state)).toBeChecked();
	});

	test('applies the values left checked, and closes', async () => {
		const onValueChange = renderFilter();

		await userEvent.click(trigger());
		await userEvent.click(box('Cerrada'));

		expect(box(SELECT_ALL)).toBePartiallyChecked();

		await userEvent.click(button('Aplicar'));

		expect(onValueChange).toHaveBeenCalledExactlyOnceWith([
			'Abierta',
			'En revisión',
		]);
		expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
		expect(trigger()).toHaveFocus();
	});

	test('shows what is filtered: the values checked, a count on the button', () => {
		renderFilter({ value: ['Cerrada'] });

		expect(screen.getByTestId('column-filter')).toHaveAttribute(
			'data-active',
			'',
		);
		expect(screen.getByText('1 valor elegido')).toBeInTheDocument();
	});

	test('opens with the values of the filter checked', async () => {
		renderFilter({ value: ['Cerrada', 'Abierta'] });

		await userEvent.click(trigger());

		expect(box('Abierta')).toBeChecked();
		expect(box('Cerrada')).toBeChecked();
		expect(box('En revisión')).not.toBeChecked();
	});

	test('applies every value as no filter at all', async () => {
		const onValueChange = renderFilter({ value: ['Cerrada'] });

		await userEvent.click(trigger());
		await userEvent.click(box(SELECT_ALL));
		await userEvent.click(button('Aplicar'));

		expect(onValueChange).toHaveBeenCalledExactlyOnceWith([]);
	});

	test('cannot apply with nothing checked', async () => {
		renderFilter();

		await userEvent.click(trigger());
		await userEvent.click(box(SELECT_ALL));

		expect(box('Abierta')).not.toBeChecked();
		expect(button('Aplicar')).toBeDisabled();
	});

	test('clears the filter at once from «Limpiar»', async () => {
		const onValueChange = renderFilter({ value: ['Cerrada'] });

		await userEvent.click(trigger());
		await userEvent.click(button('Limpiar'));

		expect(onValueChange).toHaveBeenCalledExactlyOnceWith([]);
		expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
	});

	test('searches the values, accents aside; «Seleccionar todo» takes the matches', async () => {
		const onValueChange = renderFilter();

		await userEvent.click(trigger());
		await userEvent.type(
			screen.getByRole('searchbox', { name: 'Buscar' }),
			'revision',
		);

		expect(
			screen.queryByRole('checkbox', { name: 'Abierta' }),
		).not.toBeInTheDocument();

		await userEvent.click(box(SELECT_ALL));
		await userEvent.click(button('Aplicar'));

		// the matches were taken off; the rest stays as it was
		expect(onValueChange).toHaveBeenCalledExactlyOnceWith([
			'Abierta',
			'Cerrada',
		]);
	});

	test('says when the search finds nothing', async () => {
		renderFilter();

		await userEvent.click(trigger());
		await userEvent.type(
			screen.getByRole('searchbox', { name: 'Buscar' }),
			'xyz',
		);

		expect(within(panel()).getByText('Sin coincidencias')).toBeVisible();
		expect(
			screen.queryByRole('checkbox', { name: SELECT_ALL }),
		).not.toBeInTheDocument();
	});

	test('applies with Enter in the search', async () => {
		const onValueChange = renderFilter();

		await userEvent.click(trigger());
		await userEvent.click(box('Abierta'));
		await userEvent.type(
			screen.getByRole('searchbox', { name: 'Buscar' }),
			'{Enter}',
		);

		expect(onValueChange).toHaveBeenCalledExactlyOnceWith([
			'Cerrada',
			'En revisión',
		]);
	});

	test('forgets what was not applied when it closes', async () => {
		const onValueChange = renderFilter();

		await userEvent.click(trigger());
		await userEvent.click(box('Abierta'));
		await userEvent.keyboard('{Escape}');
		await userEvent.click(trigger());

		expect(box('Abierta')).toBeChecked();
		expect(onValueChange).not.toHaveBeenCalled();
	});

	test('follows the value its parent keeps', async () => {
		render(<Controlled />);

		await userEvent.click(trigger());
		await userEvent.click(box('Abierta'));
		await userEvent.click(button('Aplicar'));

		expect(screen.getByRole('status')).toHaveTextContent(
			'Cerrada, En revisión',
		);
		expect(screen.getByText('2 valores elegidos')).toBeInTheDocument();
	});

	test('names an empty value, takes options with labels and its own texts', async () => {
		renderFilter({
			labels: { apply: 'Filtrar', empty: '(Sin unidad)' },
			options: [{ label: 'Urgencia', value: 'URG' }, ''],
		});

		await userEvent.click(trigger());

		expect(box('Urgencia')).toBeChecked();
		expect(box('(Sin unidad)')).toBeChecked();
		expect(button('Filtrar')).toBeEnabled();
	});
});
