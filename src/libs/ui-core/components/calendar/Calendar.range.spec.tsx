import {
	act,
	cleanup,
	fireEvent,
	render,
	screen,
	within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { Calendar, type DateRange } from './Calendar.tsx';

const day = (name: string) => screen.getByRole('button', { name });
const START = ', inicio del período';
const END = ', fin del período';
const NOV_5 = 'jueves, 5 de noviembre de 2026';
const NOV_10 = 'martes, 10 de noviembre de 2026';
const NOV_12 = 'jueves, 12 de noviembre de 2026';
const NOV_3 = 'martes, 3 de noviembre de 2026';
const PRESSED = 'aria-pressed';
const DAY_5 = '2026-11-05';
const START_5 = '2026-11-05 start';

/** The days of the grid that a period marks, and how. */
const marked = () =>
	within(screen.getByRole('grid'))
		.getAllByRole('button')
		.filter((button) => button.dataset.range)
		.map(
			(button) =>
				`${button.dataset.date} ${button.dataset.range}${button.dataset.preview === undefined ? '' : ' preview'}`,
		);

const Controlled = ({ initial }: { initial: DateRange }) => {
	const [range, setRange] = useState(initial);

	return (
		<>
			<Calendar mode='range' onRangeChange={setRange} range={range} />
			<output>{`${range.start}/${range.end}`}</output>
		</>
	);
};

inChile();

describe('Calendar in range mode', () => {
	// hooks
	beforeEach(() => {
		// a Thursday in Chile
		vi.useFakeTimers({ toFake: ['Date'] });
		vi.setSystemTime(new Date('2026-11-05T15:00:00Z'));
	});

	afterEach(() => {
		cleanup();
		vi.useRealTimers();
	});

	// tests
	test('takes a first day as the start and a second as the end', async () => {
		const onRangeChange = vi.fn();

		render(<Calendar mode='range' onRangeChange={onRangeChange} />);

		await userEvent.click(day(NOV_5));
		await userEvent.click(day(NOV_12));

		expect(onRangeChange.mock.calls).toStrictEqual([
			[{ end: '', start: DAY_5 }],
			[{ end: '2026-11-12', start: DAY_5 }],
		]);
		expect(day(NOV_5 + START)).toHaveAttribute(PRESSED, 'true');
		expect(day(NOV_12 + END)).toHaveAttribute(PRESSED, 'true');
		expect(day('viernes, 6 de noviembre de 2026')).toHaveAttribute(
			PRESSED,
			'false',
		);
		expect(marked()).toStrictEqual([
			START_5,
			'2026-11-06 middle',
			'2026-11-07 middle',
			'2026-11-08 middle',
			'2026-11-09 middle',
			'2026-11-10 middle',
			'2026-11-11 middle',
			'2026-11-12 end',
		]);
	});

	test('swaps the days when the second comes before the first', async () => {
		const onRangeChange = vi.fn();

		render(<Calendar mode='range' onRangeChange={onRangeChange} />);

		await userEvent.click(day(NOV_5));
		await userEvent.click(day(NOV_3));

		expect(onRangeChange).toHaveBeenLastCalledWith({
			end: DAY_5,
			start: '2026-11-03',
		});
	});

	test('starts a new period with a pick once one is complete', async () => {
		render(<Controlled initial={{ end: '2026-11-12', start: DAY_5 }} />);

		await userEvent.click(day(NOV_10));

		expect(screen.getByRole('status')).toHaveTextContent('2026-11-10/');
		expect(day(NOV_10 + START)).toHaveAttribute(PRESSED, 'true');
		expect(day(NOV_12)).toHaveAttribute(PRESSED, 'false');
	});

	test('makes a period of one day from the same day picked twice', async () => {
		render(<Controlled initial={{ end: '', start: '' }} />);

		await userEvent.click(day(NOV_5));
		await userEvent.click(day(NOV_5 + START));

		expect(screen.getByRole('status')).toHaveTextContent(
			'2026-11-05/2026-11-05',
		);
		expect(day(NOV_5 + START + END)).toHaveAttribute(PRESSED, 'true');
	});

	test('previews the period under the pointer while its end is chosen', async () => {
		render(<Calendar mode='range' />);

		await userEvent.click(day(NOV_5));
		fireEvent.mouseEnter(day('sábado, 7 de noviembre de 2026'));

		expect(marked()).toStrictEqual([
			START_5,
			'2026-11-06 middle preview',
			'2026-11-07 end preview',
		]);

		fireEvent.mouseLeave(day('sábado, 7 de noviembre de 2026'));

		expect(marked()).toStrictEqual([START_5]);
	});

	test('previews the period on the day the keys move to', async () => {
		render(<Calendar mode='range' />);

		await userEvent.click(day(NOV_5));
		await userEvent.keyboard('{ArrowLeft}');

		expect(day('miércoles, 4 de noviembre de 2026')).toHaveFocus();
		expect(marked()).toStrictEqual([
			'2026-11-04 start preview',
			'2026-11-05 end',
		]);

		await userEvent.keyboard('{Enter}');

		expect(day(`miércoles, 4 de noviembre de 2026${START}`)).toHaveFocus();
		expect(marked()).toStrictEqual(['2026-11-04 start', '2026-11-05 end']);
	});

	test('lets the preview of the focus go when the focus leaves the days', async () => {
		render(
			<>
				<Calendar mode='range' />
				<button type='button'>Después</button>
			</>,
		);

		await userEvent.click(day(NOV_5));
		await userEvent.keyboard('{ArrowRight}{ArrowRight}');

		expect(marked()).toStrictEqual([
			START_5,
			'2026-11-06 middle preview',
			'2026-11-07 end preview',
		]);

		act(() => screen.getByRole('button', { name: 'Después' }).focus());

		expect(marked()).toStrictEqual([START_5]);
	});

	test('goes back to the preview of the focused day when the pointer leaves', async () => {
		render(<Calendar mode='range' />);

		await userEvent.click(day(NOV_5));
		await userEvent.keyboard('{ArrowRight}{ArrowRight}');
		fireEvent.mouseEnter(day(NOV_10));
		fireEvent.mouseLeave(day(NOV_10));

		expect(marked()).toStrictEqual([
			START_5,
			'2026-11-06 middle preview',
			'2026-11-07 end preview',
		]);
	});

	test('shows the month of a period given from outside', () => {
		render(
			<Calendar
				mode='range'
				range={{ end: '2027-01-20', start: '2027-01-10' }}
			/>,
		);

		expect(
			screen.getByRole('grid', { name: 'enero de 2027' }),
		).toBeVisible();
		expect(day(`domingo, 10 de enero de 2027${START}`)).toHaveAttribute(
			'tabindex',
			'0',
		);
	});

	test('starts uncontrolled from its first period, and takes other texts', () => {
		render(
			<Calendar
				defaultRange={{ end: '2026-11-06', start: DAY_5 }}
				labels={{ rangeEnd: 'hasta', rangeStart: 'desde' }}
				mode='range'
			/>,
		);

		expect(day(`${NOV_5}, desde`)).toHaveAttribute(PRESSED, 'true');
		expect(day('viernes, 6 de noviembre de 2026, hasta')).toBeVisible();
	});

	test('leaves out of the period the days beyond its limits', async () => {
		render(<Calendar max='2026-11-20' min='2026-11-04' mode='range' />);

		expect(day(NOV_3)).toBeDisabled();

		await userEvent.click(day(NOV_5));

		expect(day('sábado, 21 de noviembre de 2026')).toBeDisabled();
	});
});
