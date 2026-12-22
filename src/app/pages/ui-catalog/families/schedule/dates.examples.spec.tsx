import { todayIso } from '#libs/ui-core';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import {
	CalendarDemoExample,
	CalendarPeriodExample,
	DatePickerExample,
	DatePickerInFiltersExample,
	DateRangePickerExample,
	DateRangePickerInFiltersExample,
	DateTimePickerExample,
	MonthCalendarExample,
	MonthPickerExample,
	TimeExample,
	TimeGridExample,
} from './dates.examples.tsx';

describe('dates examples', () => {
	// hooks

	beforeEach(() => {
		render(
			<>
				<CalendarDemoExample />
				<DatePickerExample />
				<DatePickerInFiltersExample />
				<CalendarPeriodExample />
				<DateRangePickerExample />
				<DateRangePickerInFiltersExample />
				<DateTimePickerExample />
				<TimeGridExample />
				<MonthPickerExample />
				<MonthCalendarExample />
				<TimeExample />
			</>,
		);
	});

	afterEach(cleanup);

	// tests

	test('says the day picked in the calendar', async () => {
		const calendar = within(
			screen.getByRole('region', { name: 'Calendar' }),
		);
		const today = calendar.getAllByRole('button', { current: 'date' })[0];

		expect(calendar.getByText('No day chosen')).toBeInTheDocument();

		await userEvent.click(today);

		expect(
			calendar.getByText(`Chosen: ${today.getAttribute('aria-label')}`),
		).toBeInTheDocument();
	});

	test('picks the date of an appointment from its calendar, written month first', async () => {
		const pickers = within(
			screen.getByRole('region', { name: 'DatePicker' }),
		);
		const field = pickers.getByRole('textbox', {
			name: /^Date of the appointment/u,
		});
		const [year, month, day] = todayIso().split('-');

		await userEvent.click(
			pickers.getAllByRole('button', { name: 'Open the calendar' })[0],
		);
		await userEvent.click(pickers.getByRole('button', { name: 'Today' }));

		expect(field).toHaveValue(`${month}/${day}/${year}`);
		expect(field).toHaveFocus();
	});

	test('shows a date it is given as the language writes it', () => {
		expect(
			screen.getByRole('textbox', { name: /^Date of birth/u }),
		).toHaveValue('05/17/1990');
	});

	test('applies a date typed in the filters at once', async () => {
		const filters = within(
			screen.getByRole('region', { name: 'DatePicker in filters' }),
		);
		const from = filters.getByRole('textbox', { name: 'From' });

		await userEvent.type(from, '03152020');

		expect(from).toHaveValue('03/15/2020');
		expect(filters.getByRole('status')).toHaveTextContent(
			'Applied: “” from 2020-03-15',
		);

		await userEvent.click(filters.getByRole('button', { name: 'Clear' }));

		await expect(
			filters.findByText('Applied: “” from any date'),
		).resolves.toBeInTheDocument();
	});

	test('takes a time typed or picked, in its three panels', async () => {
		const example = within(
			screen.getByRole('region', { name: 'TimePicker' }),
		);
		const incident = example.getByRole('textbox', {
			name: 'Time of the incident',
		});

		await userEvent.type(incident, '0930');

		expect(incident).toHaveValue('09:30');
		expect(
			example.getByText('Time of the incident: 09:30'),
		).toBeInTheDocument();
		expect(
			example.getByRole('textbox', { name: 'Time of the visit' }),
		).toHaveValue('14:35');

		await userEvent.click(
			example.getAllByRole('button', {
				name: 'Open the time picker',
			})[1],
		);
		await userEvent.click(example.getByRole('option', { name: '10:30' }));

		expect(
			example.getByRole('textbox', { name: 'Time of the appointment' }),
		).toHaveValue('10:30');
	});
});
