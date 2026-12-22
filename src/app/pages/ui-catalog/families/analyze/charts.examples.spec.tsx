import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import {
	BarChartExample,
	DonutChartExample,
	LegendExample,
	LineChartExample,
	SparklineExample,
} from './charts.examples.tsx';

describe('charts examples', () => {
	// hooks

	beforeEach(() => {
		render(
			<>
				<LegendExample />
				<BarChartExample />
				<DonutChartExample />
				<LineChartExample />
				<SparklineExample />
			</>,
		);
	});

	afterEach(cleanup);

	// tests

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

	test('draws the trends, a missing reading said in the table and the range in the key', () => {
		const example = within(
			screen.getByRole('region', { name: 'LineChart' }),
		);

		expect(
			example.getByRole('img', { name: 'Sick leaves by month' }),
		).toBeInTheDocument();
		expect(
			within(
				example.getByRole('table', { name: 'Blood pressure' }),
			).getByRole('row', { name: 'Nov 24 No data No data' }),
		).toBeInTheDocument();
		expect(
			example.getByText('Normal systolic: 90 mmHg to 120 mmHg'),
		).toBeInTheDocument();
		expect(
			example.getByLabelText('Nov 10 · Systolic: 142 mmHg'),
		).toBeInTheDocument();
	});

	test('says each sparkline in words', () => {
		expect(
			screen.getByRole('img', {
				name: 'Sick leaves, Central Hospital: from 1,240 to 1,290; lowest 1,198, highest 1,402',
			}),
		).toBeInTheDocument();
	});
});
