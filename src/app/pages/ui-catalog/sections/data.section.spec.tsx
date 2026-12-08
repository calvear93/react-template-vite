import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { DataSection } from './data.section.tsx';

describe(DataSection, () => {
	// hooks
	beforeEach(() => {
		render(<DataSection />);
	});

	afterEach(cleanup);

	// tests
	test.each([
		'ColumnFilter and CsvExportButton',
		'ImportPreview',
		'Legend',
		'BarChart',
		'DonutChart',
	])('has the example “%s”', (title) => {
		expect(screen.getByRole('region', { name: title })).toBeInTheDocument();
	});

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

	test('draws the charts as images named by their labels', () => {
		expect(
			screen.getByRole('img', { name: 'Reports by month' }),
		).toBeInTheDocument();
		expect(
			screen.getByRole('img', { name: 'Claims by region and kind' }),
		).toBeInTheDocument();
		expect(
			screen.getByRole('img', { name: 'Reports by status' }),
		).toBeInTheDocument();
		// the total of the donut, in its centre
		expect(screen.getByText('533')).toBeInTheDocument();
	});
});
