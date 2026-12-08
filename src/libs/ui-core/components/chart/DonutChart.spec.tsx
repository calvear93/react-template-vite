import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, test } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { DonutChart, type DonutChartProps } from './DonutChart.tsx';

inChile();

const LABEL = 'Denuncias por estado';
const ITEMS: DonutChartProps['items'] = [
	{ label: 'Abiertas', value: 1200 },
	{ label: 'En revisión', value: 600 },
	{ label: 'Cerradas', value: 0 },
	{ color: 'var(--ui-color-danger-line)', label: 'Vencidas', value: 200 },
];

const renderChart = (props: Partial<DonutChartProps> = {}) =>
	render(
		<DonutChart
			data-testid='chart'
			items={ITEMS}
			label={LABEL}
			{...props}
		/>,
	);

const drawing = () => screen.getByRole('img', { name: LABEL });

describe(DonutChart, () => {
	// hooks
	afterEach(cleanup);

	// tests
	test('is an image named by its label, its data and shares in a table', () => {
		renderChart();

		const table = within(screen.getByRole('table', { name: LABEL }));

		expect(
			table
				.getAllByRole('columnheader')
				.map((header) => header.textContent),
		).toStrictEqual(['Categoría', 'Valor', 'Porcentaje']);
		expect(
			table.getByRole('row', { name: 'Abiertas 1.200 60%' }),
		).toBeInTheDocument();
		expect(
			table.getByRole('row', { name: 'Cerradas 0 0%' }),
		).toBeInTheDocument();
		expect(screen.getByTestId('chart')).toHaveAttribute(
			'data-kind',
			'donut',
		);
	});

	test('draws a slice per value over zero, in the palette or its own colour', () => {
		renderChart();

		expect(screen.getByLabelText('Abiertas: 1.200 (60%)')).toHaveStyle(
			expect.stringContaining('var(--ui-chart-1)'),
		);
		expect(screen.getByLabelText('Vencidas: 200 (10%)')).toHaveStyle(
			expect.stringContaining('var(--ui-color-danger-line)'),
		);
		expect(screen.queryByLabelText(/^Cerradas/u)).not.toBeInTheDocument();
	});

	test('shows the total in its centre, or what it is given', () => {
		renderChart();

		expect(screen.getByText('2.000')).toBeInTheDocument();
		expect(screen.getByText('Total')).toBeInTheDocument();

		cleanup();
		renderChart({ centerLabel: 'vencidas', centerValue: '10 %' });

		expect(screen.getByText('10 %')).toBeInTheDocument();
		expect(screen.getByText('vencidas')).toBeInTheDocument();
	});

	test('lists every item in its legend, with its value', () => {
		renderChart();

		const legend = within(screen.getByRole('list', { name: 'Leyenda' }));

		expect(legend.getAllByRole('listitem')).toHaveLength(4);
		expect(legend.getByText('1.200')).toBeInTheDocument();

		cleanup();
		renderChart({ legend: false });

		expect(screen.queryByRole('list')).not.toBeInTheDocument();
	});

	test('shows a slice in a tooltip on hover and with the keyboard', async () => {
		renderChart();

		await userEvent.hover(screen.getByLabelText('En revisión: 600 (30%)'));

		expect(
			screen.getByText('En revisión: 600 (30%)', {
				selector: '[popover] > span',
			}),
		).toBeInTheDocument();

		await userEvent.unhover(drawing());
		await userEvent.tab();
		await userEvent.keyboard('{ArrowDown}{ArrowDown}');

		expect(drawing()).toHaveFocus();
		expect(screen.getByRole('status')).toHaveTextContent(
			'Vencidas: 200 (10%)',
		);
	});

	test('draws a whole ring for one value, and none for nothing', () => {
		renderChart({ items: [{ label: 'Abiertas', value: 3 }] });

		expect(screen.getByLabelText('Abiertas: 3 (100%)')).toBeInTheDocument();

		cleanup();
		renderChart({
			items: [{ label: 'Abiertas', value: 0 }],
			labels: { empty: 'Sin datos' },
		});

		expect(drawing()).not.toHaveAttribute('tabindex');
		expect(screen.getByText('Sin datos')).toBeInTheDocument();
	});
});
