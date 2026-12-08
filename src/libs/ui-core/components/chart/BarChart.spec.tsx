import { act, cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { mockResizeObserver } from '../../__mocks__/resize-observer.mock.ts';
import { BarChart, type BarChartProps } from './BarChart.tsx';

inChile();

const LABEL = 'Denuncias por mes';
const MONTHS = ['Ene', 'Feb', 'Mar'];
const SERIES: BarChartProps['series'] = [
	{ label: 'Abiertas', values: [40, 1250, 12] },
	{ label: 'Cerradas', values: [60, 30, 0] },
];

const renderChart = (props: Partial<BarChartProps> = {}) =>
	render(
		<BarChart
			categories={MONTHS}
			data-testid='chart'
			label={LABEL}
			series={SERIES}
			{...props}
		/>,
	);

const FIRST = 'Ene · Abiertas: 40';
const SECOND = 'Ene · Cerradas: 60';
const LAST = 'Mar · Cerradas: 0';

const drawing = () => screen.getByRole('img', { name: LABEL });
const status = () => screen.getByRole('status');
/** The bubble of the tooltip, drawn for the eye in a popup. */
const tooltip = (text: string) =>
	screen.queryByText(text, { selector: '[popover] > span' });

describe(BarChart, () => {
	// hooks
	afterEach(() => {
		cleanup();
		vi.restoreAllMocks();
	});

	// tests
	test('is an image named by its label, its data in a table for assistive technology', () => {
		renderChart();

		expect(drawing()).toHaveAttribute('tabindex', '0');

		const table = screen.getByRole('table', { name: LABEL });

		expect(
			within(table)
				.getAllByRole('columnheader')
				.map((header) => header.textContent),
		).toStrictEqual(['Categoría', 'Abiertas', 'Cerradas']);
		expect(
			within(table).getByRole('row', { name: 'Feb 1.250 30' }),
		).toBeInTheDocument();
	});

	test('draws a bar per category and series, each in its colour of the palette', () => {
		renderChart();

		expect(screen.getByLabelText('Feb · Abiertas: 1.250')).toHaveStyle(
			expect.stringContaining('var(--ui-chart-1)'),
		);
		expect(screen.getByLabelText('Feb · Cerradas: 30')).toHaveStyle(
			expect.stringContaining('var(--ui-chart-2)'),
		);
		expect(screen.getByLabelText(LAST)).toBeInTheDocument();
	});

	test('names its series in a legend, which one series does without', () => {
		renderChart();

		expect(
			within(screen.getByRole('list', { name: 'Leyenda' })).getAllByRole(
				'listitem',
			),
		).toHaveLength(2);

		cleanup();
		renderChart({ series: SERIES.slice(0, 1) });

		expect(screen.queryByRole('list')).not.toBeInTheDocument();
		expect(screen.getByLabelText('Feb: 1.250')).toBeInTheDocument();
	});

	test('shows the tooltip of the bar under the pointer', async () => {
		renderChart();

		await userEvent.hover(screen.getByLabelText(SECOND));

		expect(tooltip(SECOND)).toBeInTheDocument();
		expect(drawing()).toHaveAttribute('data-active', '');

		await userEvent.unhover(drawing());

		expect(tooltip(SECOND)).not.toBeInTheDocument();
	});

	test('moves between the bars with the arrows, saying each one', async () => {
		renderChart();

		await userEvent.tab();

		expect(drawing()).toHaveFocus();
		expect(status()).toHaveTextContent(FIRST);

		await userEvent.keyboard('{ArrowRight}');

		expect(status()).toHaveTextContent(SECOND);
		expect(tooltip(SECOND)).toBeInTheDocument();

		await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');

		expect(status()).toHaveTextContent(LAST);
	});

	test('goes to the ends with Home and End, hides with Escape and with the focus', async () => {
		renderChart();

		await userEvent.tab();
		await userEvent.keyboard('{End}');

		expect(status()).toHaveTextContent(LAST);

		await userEvent.keyboard('{Home}');

		expect(status()).toHaveTextContent(FIRST);

		await userEvent.keyboard('{Escape}');

		expect(status()).toBeEmptyDOMElement();

		await userEvent.keyboard('{ArrowDown}');
		await userEvent.tab();

		expect(status()).toBeEmptyDOMElement();
	});

	test('keeps the bar of the keyboard when the pointer leaves', async () => {
		renderChart();

		await userEvent.tab();
		await userEvent.unhover(drawing());

		expect(tooltip(FIRST)).toBeInTheDocument();
	});

	test('stacks the series, each total in the table and over its stack', () => {
		renderChart({ showValues: true, stacked: true });

		const table = screen.getByRole('table', { name: LABEL });

		expect(
			within(table).getAllByRole('columnheader').at(-1),
		).toHaveTextContent('Total');
		expect(
			within(table).getByRole('row', { name: 'Feb 1.250 30 1.280' }),
		).toBeInTheDocument();
		expect(
			screen.getByText('1.280', { selector: 'text' }),
		).toBeInTheDocument();
		expect(screen.getByTestId('chart')).toHaveAttribute('data-stacked', '');
	});

	test('writes each value at the end of its bar when asked, with its format', () => {
		renderChart({
			showValues: true,
			formatValue: (value) => `${value} casos`,
		});

		expect(
			screen.getByText('1250 casos', { selector: 'text' }),
		).toBeInTheDocument();
		expect(
			screen.getByLabelText('Feb · Abiertas: 1250 casos'),
		).toBeInTheDocument();
	});

	test('lies horizontal, its bars along the width', () => {
		renderChart({ orientation: 'horizontal' });

		expect(screen.getByTestId('chart')).toHaveAttribute(
			'data-orientation',
			'horizontal',
		);
		expect(screen.getByText('Feb', { selector: 'text' })).toHaveAttribute(
			'text-anchor',
			'end',
		);
	});

	test('draws at the width of its box, and follows it', () => {
		const sizes = mockResizeObserver();
		const width = vi
			.spyOn(HTMLElement.prototype, 'clientWidth', 'get')
			.mockReturnValue(480);

		renderChart({ height: 200 });

		expect(drawing()).toHaveAttribute('viewBox', '0 0 480 200');

		width.mockReturnValue(360);
		act(() => sizes.resize());

		expect(drawing()).toHaveAttribute('viewBox', '0 0 360 200');
	});

	test('takes its own texts, and no Tab stop without bars', () => {
		renderChart({
			categories: [],
			labels: { category: 'Mes', legend: 'Series' },
		});

		expect(drawing()).not.toHaveAttribute('tabindex');
		expect(
			within(screen.getByRole('table')).getByRole('columnheader', {
				name: 'Mes',
			}),
		).toBeInTheDocument();
		expect(
			screen.getByRole('list', { name: 'Series' }),
		).toBeInTheDocument();
	});
});
