import { act, cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { mockResizeObserver } from '../../__mocks__/resize-observer.mock.ts';
import { LineChart, type LineChartProps } from './LineChart.tsx';

inChile();

const LABEL = 'Licencias por mes';
const MONTHS = ['Ene', 'Feb', 'Mar'];
const SERIES: LineChartProps['series'] = [
	{ label: 'Emitidas', values: [40, 1250, 12] },
	{ label: 'Rechazadas', values: [60, null, 0] },
];

const renderChart = (props: Partial<LineChartProps> = {}) =>
	render(
		<LineChart
			categories={MONTHS}
			data-testid='chart'
			label={LABEL}
			series={SERIES}
			{...props}
		/>,
	);

const FIRST = 'Ene · Emitidas: 40';
const SECOND = 'Ene · Rechazadas: 60';
const THIRD = 'Feb · Emitidas: 1.250';
const LAST = 'Mar · Rechazadas: 0';

const drawing = () => screen.getByRole('img', { name: LABEL });
const status = () => screen.getByRole('status');
/** The bubble of the tooltip, drawn for the eye in a popup. */
const tooltip = (text: string) =>
	screen.queryByText(text, { selector: '[popover] > span' });
const key = (name = 'Leyenda') =>
	within(screen.getByRole('list', { name })).getAllByRole('listitem');

describe(LineChart, () => {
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
		).toStrictEqual(['Categoría', 'Emitidas', 'Rechazadas']);
		expect(
			within(table).getByRole('row', { name: 'Ene 40 60' }),
		).toBeInTheDocument();
	});

	test('draws a point per value, each series in its colour of the palette', () => {
		renderChart();

		expect(screen.getByLabelText(THIRD)).toHaveStyle(
			expect.stringContaining('var(--ui-chart-1)'),
		);
		expect(screen.getByLabelText(SECOND)).toHaveStyle(
			expect.stringContaining('var(--ui-chart-2)'),
		);
		expect(screen.getByLabelText(LAST)).toBeInTheDocument();
	});

	test('breaks the line where a value is missing, said in the table', () => {
		renderChart();

		expect(
			screen.queryByLabelText(/^Feb · Rechazadas/u),
		).not.toBeInTheDocument();
		expect(
			within(screen.getByRole('table')).getByRole('row', {
				name: 'Feb 1.250 Sin dato',
			}),
		).toBeInTheDocument();
		// Emitidas: one unbroken line; Rechazadas: two lone points, no line
		expect(screen.getAllByLabelText('Emitidas')).toHaveLength(1);
		expect(screen.queryByLabelText('Rechazadas')).not.toBeInTheDocument();
	});

	test('tells its series apart by marker and dash, named in a key', () => {
		renderChart();

		expect(key().map((item) => item.textContent)).toStrictEqual([
			'Emitidas',
			'Rechazadas',
		]);
		expect(screen.getByLabelText(FIRST).getAttribute('d')).not.toBe(
			screen.getByLabelText(SECOND).getAttribute('d'),
		);

		cleanup();
		renderChart({
			series: [
				{ label: 'Emitidas', values: [1, 2, 3] },
				{ label: 'Rechazadas', values: [3, 2, 1] },
			],
		});

		expect(screen.getByLabelText('Emitidas')).not.toHaveAttribute(
			'stroke-dasharray',
		);
		expect(screen.getByLabelText('Rechazadas')).toHaveAttribute(
			'stroke-dasharray',
		);
	});

	test('does without a key for one series', () => {
		renderChart({ series: SERIES.slice(0, 1) });

		expect(screen.queryByRole('list')).not.toBeInTheDocument();
		expect(screen.getByLabelText('Feb: 1.250')).toBeInTheDocument();
	});

	test('shows the tooltip of the point under the pointer', async () => {
		renderChart();

		await userEvent.hover(screen.getByLabelText(SECOND));

		expect(tooltip(SECOND)).toBeInTheDocument();
		expect(drawing()).toHaveAttribute('data-active', '');
		expect(screen.getByLabelText(SECOND)).toHaveAttribute(
			'data-active',
			'',
		);

		await userEvent.unhover(drawing());

		expect(tooltip(SECOND)).not.toBeInTheDocument();
	});

	test('moves between the points with the arrows, saying each one', async () => {
		renderChart();

		await userEvent.tab();

		expect(drawing()).toHaveFocus();
		expect(status()).toHaveTextContent(FIRST);

		await userEvent.keyboard('{ArrowRight}');

		expect(status()).toHaveTextContent(SECOND);
		expect(tooltip(SECOND)).toBeInTheDocument();

		// the missing value is no stop
		await userEvent.keyboard('{ArrowRight}{ArrowRight}');

		expect(status()).toHaveTextContent('Mar · Emitidas: 12');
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

	test('keeps the point of the keyboard when the pointer leaves', async () => {
		renderChart();

		await userEvent.tab();
		await userEvent.unhover(drawing());

		expect(tooltip(FIRST)).toBeInTheDocument();
	});

	test('fills the area under its lines when asked', () => {
		renderChart();

		expect(screen.getByTestId('chart')).not.toHaveAttribute('data-area');
		expect(
			screen.queryByLabelText('Emitidas', { selector: '[data-area]' }),
		).not.toBeInTheDocument();

		cleanup();
		renderChart({ area: true });

		expect(screen.getByTestId('chart')).toHaveAttribute('data-area', '');
		expect(
			screen.getByLabelText('Emitidas', { selector: '[data-area]' }),
		).toBeInTheDocument();
	});

	test('draws a reference range and names it with its limits in the key', () => {
		renderChart({
			reference: { from: 90, label: 'Rango normal', to: 120 },
			series: SERIES.slice(0, 1),
			formatValue: (value) => `${value} mmHg`,
		});

		expect(key().map((item) => item.textContent)).toStrictEqual([
			'Emitidas',
			'Rango normal: 90 mmHg a 120 mmHg',
		]);
		expect(
			screen.getByLabelText('Rango normal: 90 mmHg a 120 mmHg'),
		).toBeInTheDocument();
		expect(screen.getByLabelText('Feb: 1250 mmHg')).toBeInTheDocument();
	});

	test('draws a reference line, and several references', () => {
		renderChart({
			reference: [{ from: 500 }, { from: 0, label: 'Meta', to: 100 }],
		});

		expect(
			key()
				.slice(2)
				.map((item) => item.textContent),
		).toStrictEqual(['Referencia: 500', 'Meta: 0 a 100']);
		expect(screen.getByLabelText('Referencia: 500')).toBeInTheDocument();
		expect(screen.getByLabelText('Meta: 0 a 100')).toBeInTheDocument();
	});

	test('starts its axis at zero unless it is fitted to the data', () => {
		const series = [{ label: 'Sistólica', values: [118, 148, 126] }];

		renderChart({ series });

		expect(screen.getByText('0', { selector: 'text' })).toBeInTheDocument();

		cleanup();
		renderChart({ fit: true, series });

		expect(
			screen.queryByText('0', { selector: 'text' }),
		).not.toBeInTheDocument();
		expect(
			screen.getByText('110', { selector: 'text' }),
		).toBeInTheDocument();
		expect(screen.getByTestId('chart')).toHaveAttribute('data-fit', '');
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

	test('takes its own texts, and no Tab stop without points', () => {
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
		expect(key('Series')).toHaveLength(2);
	});

	test('hides its key when told, and keeps the class given', () => {
		renderChart({ className: 'extra', legend: false });

		expect(screen.queryByRole('list')).not.toBeInTheDocument();
		expect(screen.getByTestId('chart')).toHaveClass('extra');
	});
});
