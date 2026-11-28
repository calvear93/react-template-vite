import { dismissToast, UiProvider } from '#libs/ui-core';
import {
	cleanup,
	fireEvent,
	render,
	screen,
	waitFor,
	within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { GridSection } from './grid.section.tsx';

const items = () =>
	within(screen.getByRole('grid', { name: 'Items of the order' }));

describe(GridSection, () => {
	// hooks
	beforeEach(() => {
		render(
			<UiProvider>
				<GridSection />
			</UiProvider>,
		);
	});

	afterEach(() => {
		cleanup();
		dismissToast();
	});

	// tests
	test.each(['EditableGrid', 'EditableGrid with thousands of rows'])(
		'has the example “%s”',
		(title) => {
			expect(
				screen.getByRole('region', { name: title }),
			).toBeInTheDocument();
		},
	);

	test('starts with its rows, and looks up what each code is', async () => {
		expect(items().getByLabelText('Code or bundle, row 1')).toHaveValue(
			'200300',
		);
		expect(screen.getByText('4 with data')).toBeInTheDocument();
		await expect(
			items().findByText('Ballpoint pen, blue'),
		).resolves.toBeInTheDocument();
		await expect(
			items().findByText('Not found'),
		).resolves.toBeInTheDocument();
		// a bundle is said without asking
		expect(
			items().getByText('Every item of the bundle is added'),
		).toBeInTheDocument();
	});

	test('marks the rows whose quantity is no number, and says so', async () => {
		const quantity = items().getByLabelText('Quantity, row 2');

		fireEvent.input(quantity, { target: { value: 'abc' } });
		fireEvent.blur(quantity);
		await userEvent.click(
			screen.getByRole('button', { name: 'Check quantities' }),
		);

		expect(screen.getByText('1 row with an error')).toBeInTheDocument();
		expect(screen.getByText('Some rows have an error')).toBeInTheDocument();

		fireEvent.input(quantity, { target: { value: '3' } });
		fireEvent.blur(quantity);
		await userEvent.click(
			screen.getByRole('button', { name: 'Check quantities' }),
		);

		expect(screen.getByText('Every row is valid')).toBeInTheDocument();
	});

	test('fills the store of every row with data, and counts them as they change', async () => {
		await userEvent.click(
			screen.getByRole('button', { name: 'Store SOUTH in every row' }),
		);

		expect(items().getByLabelText('Store, row 4')).toHaveValue('SOUTH');
		expect(items().getByLabelText('Store, row 5')).toHaveValue('');

		const code = items().getByLabelText('Code or bundle, row 5');

		fireEvent.input(code, { target: { value: '200314' } });
		fireEvent.blur(code);

		expect(screen.getByText('5 with data')).toBeInTheDocument();
	});

	test('suggests the items a text names, and takes the one chosen', async () => {
		const code = items().getByLabelText<HTMLInputElement>(
			'Code or bundle, row 5',
		);

		code.focus();
		fireEvent.input(code, { target: { value: 'bubble' } });

		// the demo store answers after its latency, past the debounce of the cell
		const list = await screen.findByRole(
			'listbox',
			{ name: 'Suggestions' },
			{ timeout: 3000 },
		);

		fireEvent.mouseDown(within(list).getAllByRole('option')[0]);

		expect(code).toHaveValue('200335');
		expect(items().getByText('Bubble wrap, 10 m')).toBeInTheDocument();
	});

	test('loads thousands of rows, and keeps only the ones in sight in the page', async () => {
		const large = screen.getByRole('grid', {
			name: 'A load of many rows',
		});

		expect(large).toHaveAttribute('aria-rowcount', '5002');

		await userEvent.click(
			screen.getByRole('button', { name: 'Load 20,000 rows' }),
		);
		await waitFor(() => {
			expect(large).toHaveAttribute('aria-rowcount', '20002');
		});

		// its head and the rows in sight: not twenty thousand
		expect(within(large).getAllByRole('row').length).toBeLessThan(100);
	});
});
