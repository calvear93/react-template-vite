import {
	act,
	cleanup,
	fireEvent,
	render,
	screen,
	within,
} from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { PeriodTimeline, type TimelinePeriod } from './PeriodTimeline.tsx';

inChile();

const TODAY = '2026-12-07';
const LABEL = 'Licencias del trabajador';
const PERIODS: TimelinePeriod[] = [
	{
		id: '1',
		end: '2026-10-15',
		label: 'Licencia 1',
		start: '2026-10-01',
		tone: 'info',
	},
	{
		id: '2',
		detail: 'Traumatología',
		end: '2026-10-20',
		label: 'Licencia 2',
		start: '2026-10-10',
		tone: 'success',
	},
	{ id: '3', label: 'Reposo', start: '2026-10-16', tone: 'warning' },
];

const list = () => screen.getByRole('list', { name: LABEL });

describe(PeriodTimeline, () => {
	// hooks
	afterEach(cleanup);

	// tests
	test('is a list of the periods, in the order they start, each said whole', () => {
		render(
			<PeriodTimeline label={LABEL} periods={PERIODS} today={TODAY} />,
		);

		expect(
			within(list())
				.getAllByRole('button')
				.map((bar) => bar.getAttribute('aria-label')),
		).toStrictEqual([
			'Licencia 1: Del 01-10-2026 al 15-10-2026, 15 días',
			'Licencia 2: Del 10-10-2026 al 20-10-2026, 11 días',
			'Reposo: Desde el 16-10-2026, en curso, 53 días',
		]);
	});

	test('puts overlapping periods in their own row, with the tone and openness on each', () => {
		const { container } = render(
			<PeriodTimeline
				data-testid='timeline'
				label={LABEL}
				periods={PERIODS}
				today={TODAY}
			/>,
		);
		const items = within(list()).getAllByRole('listitem');

		expect(
			items.map((item) =>
				item.style.getPropertyValue('--ui-period-lane'),
			),
		).toStrictEqual(['0', '1', '0']);
		expect(items.map((item) => item.dataset.tone)).toStrictEqual([
			'info',
			'success',
			'warning',
		]);
		expect(items[2]).toHaveAttribute('data-open');
		expect(
			screen
				.getByTestId('timeline')
				.style.getPropertyValue('--ui-period-lanes'),
		).toBe('2');
		expect(container).toHaveTextContent('oct 2026');
	});

	test('marks today, and says it', () => {
		render(
			<PeriodTimeline label={LABEL} periods={PERIODS} today={TODAY} />,
		);

		expect(screen.getByText('Hoy: 07-12-2026')).toBeInTheDocument();
	});

	test('shows the dates, the days and the detail of a period on focus', () => {
		render(
			<PeriodTimeline label={LABEL} periods={PERIODS} today={TODAY} />,
		);

		act(() => screen.getByRole('button', { name: /^Licencia 2/u }).focus());

		expect(screen.getByText('Traumatología')).toBeInTheDocument();
		expect(screen.getAllByText('11 días')[0]).toBeInTheDocument();
	});

	test('tells which period was pressed', () => {
		const onPeriodSelect = vi.fn();

		render(
			<PeriodTimeline
				label={LABEL}
				onPeriodSelect={onPeriodSelect}
				periods={PERIODS}
				today={TODAY}
			/>,
		);
		fireEvent.click(screen.getByRole('button', { name: /^Reposo/u }));

		expect(onPeriodSelect).toHaveBeenCalledWith(PERIODS[2]);
	});

	test('shows the days given, and no mark when today is out of them', () => {
		render(
			<PeriodTimeline
				from='2026-10-01'
				label={LABEL}
				periods={PERIODS}
				to='2026-10-31'
				today={TODAY}
			/>,
		);

		expect(screen.queryByText(/^Hoy/u)).not.toBeInTheDocument();
		// a month: the axis names the Mondays
		expect(screen.getByText('5 oct')).toBeInTheDocument();
	});

	test('is an empty list without periods, and takes neutral as the default tone', () => {
		render(<PeriodTimeline label={LABEL} periods={[]} today={TODAY} />);

		expect(within(list()).queryAllByRole('listitem')).toHaveLength(0);

		cleanup();
		render(
			<PeriodTimeline
				label={LABEL}
				periods={[
					{ id: 'x', end: TODAY, label: 'Ausencia', start: TODAY },
				]}
				today={TODAY}
			/>,
		);

		expect(within(list()).getByRole('listitem')).toHaveAttribute(
			'data-tone',
			'neutral',
		);
	});

	test('shows what it is given instead of an empty line, only without periods', () => {
		const empty = <p>Sin licencias registradas</p>;
		const { rerender } = render(
			<PeriodTimeline
				data-testid='timeline'
				empty={empty}
				label={LABEL}
				periods={[]}
				today={TODAY}
			/>,
		);

		expect(screen.getByTestId('timeline')).toHaveTextContent(
			'Sin licencias registradas',
		);
		expect(screen.queryByRole('list')).not.toBeInTheDocument();
		// neither the axis nor the mark of today
		expect(screen.getByTestId('timeline')).not.toHaveTextContent('Hoy');

		rerender(
			<PeriodTimeline
				empty={empty}
				label={LABEL}
				periods={PERIODS}
				today={TODAY}
			/>,
		);

		expect(within(list()).getAllByRole('listitem')).toHaveLength(3);
		expect(
			screen.queryByText('Sin licencias registradas'),
		).not.toBeInTheDocument();
	});

	test('takes the texts given and passes its class and ref', () => {
		const ref = createRef<HTMLDivElement>();

		render(
			<PeriodTimeline
				className='extra'
				data-testid='timeline'
				label={LABEL}
				labels={{ days: ['{count} d', '{count} d'], today: undefined }}
				periods={PERIODS}
				ref={ref}
				today={TODAY}
			/>,
		);

		expect(
			screen.getByRole('button', { name: /^Licencia 1/u }),
		).toHaveAccessibleName(
			'Licencia 1: Del 01-10-2026 al 15-10-2026, 15 d',
		);
		expect(screen.getByTestId('timeline')).toHaveClass('extra');
		expect(ref.current).toBe(screen.getByTestId('timeline'));
	});
});
