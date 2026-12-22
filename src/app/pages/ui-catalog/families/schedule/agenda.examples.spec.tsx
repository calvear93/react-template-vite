import { dismissToast, Toaster } from '#libs/ui-core';
import {
	cleanup,
	fireEvent,
	render,
	screen,
	within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import {
	EventCalendarExample,
	PeriodTimelineExample,
	ResourceScheduleExample,
} from './agenda.examples.tsx';

const example = (title: string) => screen.getByRole('region', { name: title });

describe('agenda examples', () => {
	// hooks

	beforeEach(() => {
		render(
			<>
				<PeriodTimelineExample />
				<ResourceScheduleExample />
				<EventCalendarExample />
				<Toaster />
			</>,
		);
	});

	afterEach(() => {
		cleanup();
		dismissToast();
		vi.useRealTimers();
		vi.restoreAllMocks();
	});

	// tests

	test('lists the sick leaves of a worker, the open one going on', () => {
		const periods = within(example('PeriodTimeline')).getByRole('list', {
			name: 'Sick leaves and rests of John Parker',
		});

		expect(within(periods).getAllByRole('button')).toHaveLength(4);
		expect(
			within(periods).getByRole('button', { name: /^Sick leave 3/u }),
		).toHaveAccessibleName(/ongoing/u);
	});

	test('shows a day of four operating rooms, and the week', () => {
		const schedule = within(example('ResourceSchedule'));

		expect(
			schedule.getAllByRole('list', { name: /^Room \d, /u }),
		).toHaveLength(4);

		fireEvent.click(schedule.getByRole('radio', { name: 'Week' }));

		expect(
			schedule.getAllByRole('list', { name: /^Room \d, /u }),
		).toHaveLength(20);
	});

	test('opens a surgery of the schedule', () => {
		fireEvent.click(
			within(example('ResourceSchedule')).getByRole('button', {
				name: /Skin graft/u,
			}),
		);

		expect(screen.getByText('Skin graft (example)')).toBeInTheDocument();
	});

	test('says why a worker has no periods instead of an empty line', () => {
		const example = within(
			screen.getByRole('region', { name: 'PeriodTimeline' }),
		);

		expect(
			example.getByRole('heading', { name: 'No sick leaves on record' }),
		).toBeInTheDocument();
	});

	test('opens an event of the agenda and changes to the week', async () => {
		const example = within(
			screen.getByRole('region', { name: 'EventCalendar' }),
		);

		await userEvent.click(
			within(
				example.getByRole('grid', { name: 'December 2026' }),
			).getByRole('button', {
				name: 'Trauma follow-up, Tuesday, December 8, 2026, 09:30 – 10:00',
			}),
		);

		expect(example.getByText('Open: Trauma follow-up')).toBeInTheDocument();

		await userEvent.click(example.getByRole('radio', { name: 'Week' }));

		expect(
			example.getByRole('grid', {
				name: 'Week of December 6 to December 12, 2026',
			}),
		).toBeInTheDocument();
	});
});
