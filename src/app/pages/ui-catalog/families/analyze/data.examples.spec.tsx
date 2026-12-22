import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import {
	ActiveFiltersExample,
	ColumnFilterExample,
	FilterGroupsDemoExample,
	FilterPanelDemoExample,
	ImportPreviewExample,
	SelectionExample,
} from './data.examples.tsx';

describe('data examples', () => {
	// hooks

	beforeEach(() => {
		render(
			<>
				<ColumnFilterExample />
				<ImportPreviewExample />
				<SelectionExample />
				<ActiveFiltersExample />
				<FilterPanelDemoExample />
				<FilterGroupsDemoExample />
			</>,
		);
	});

	afterEach(cleanup);

	// tests

	test('filters the reports by a column, its filters kept above the rows', async () => {
		const example = screen.getByRole('region', {
			name: 'ColumnFilter and CsvExportButton',
		});

		expect(within(example).getAllByRole('row')).toHaveLength(7);

		await userEvent.click(
			within(example).getByRole('button', { name: 'Filter Status' }),
		);
		await userEvent.click(screen.getByRole('checkbox', { name: 'Open' }));
		await userEvent.click(screen.getByRole('checkbox', { name: 'Closed' }));
		await userEvent.click(screen.getByRole('button', { name: 'Apply' }));

		expect(within(example).getAllByRole('row')).toHaveLength(3);
		expect(within(example).getByText('1 value chosen')).toBeInTheDocument();
		expect(
			within(example).getByRole('button', { name: 'Export CSV' }),
		).toBeInTheDocument();
	});

	test('previews the sample file of workers with its errors', () => {
		const example = screen.getByRole('region', { name: 'ImportPreview' });

		expect(
			within(example).getByText('6 rows · 4 columns'),
		).toBeInTheDocument();
		expect(within(example).getByRole('alert')).toHaveTextContent(
			/^2 errors/u,
		);
		expect(
			within(example).getByText('Row 3 · Email: not a valid email'),
		).toBeInTheDocument();
	});

	test('approves the selected leaves from the bar, the ones not pending out of reach', async () => {
		const example = within(
			screen.getByRole('region', {
				name: 'DataTable: worklist with selection',
			}),
		);

		await userEvent.click(
			example.getByRole('checkbox', {
				name: 'Select leave LM-2026-0412',
			}),
		);
		await userEvent.click(
			example.getByRole('checkbox', {
				name: 'Select leave LM-2026-0414',
			}),
		);

		expect(
			example.getByRole('checkbox', {
				name: 'Select leave LM-2026-0413',
			}),
		).toBeDisabled();

		await userEvent.click(example.getByRole('button', { name: 'Approve' }));

		expect(example.getByText('Approved: 2')).toBeInTheDocument();
	});

	test('hides a column of the worklist from «Columns»', async () => {
		const example = within(
			screen.getByRole('region', {
				name: 'DataTable: worklist with selection',
			}),
		);

		await userEvent.click(example.getByRole('button', { name: 'Columns' }));
		await userEvent.click(
			within(screen.getByRole('dialog', { name: 'Columns' })).getByRole(
				'checkbox',
				{ name: 'Worker' },
			),
		);

		expect(
			example.queryByRole('columnheader', { name: 'Worker' }),
		).not.toBeInTheDocument();
	});
});
