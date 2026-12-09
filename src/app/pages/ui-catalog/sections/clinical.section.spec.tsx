import { dismissToast, Toaster } from '#libs/ui-core';
import {
	act,
	cleanup,
	fireEvent,
	render,
	screen,
	within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { ClinicalSection } from './clinical.section.tsx';

const example = (title: string) => screen.getByRole('region', { name: title });

describe(ClinicalSection, () => {
	// hooks
	beforeEach(() => {
		render(
			<>
				<ClinicalSection />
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
	test.each([
		'PatientBanner',
		'SignaturePad',
		'PeriodTimeline',
		'ResourceSchedule',
		'IdleWarning',
	])('has the example “%s”', (title) => {
		expect(example(title)).toBeInTheDocument();
	});

	test('shows a patient with the document to copy and the alerts', () => {
		const banner = within(example('PatientBanner')).getByRole('region', {
			name: 'Patient',
		});

		expect(
			within(banner).getByText('Mary Jane Collins'),
		).toBeInTheDocument();
		expect(
			within(banner).getByRole('button', { name: 'Copy ID' }),
		).toBeInTheDocument();
		expect(
			within(
				within(banner).getByRole('list', { name: 'Clinical alerts' }),
			)
				.getAllByRole('listitem')
				.map((item) => item.textContent),
		).toStrictEqual([
			'Penicillin allergy (High severity)',
			'Contact isolation (Moderate severity)',
			'Fall risk (Moderate severity)',
			'Organ donor',
		]);
	});

	test('asks for the signature before saving the consent', () => {
		fireEvent.click(
			screen.getByRole('button', { name: 'Save the consent' }),
		);

		expect(
			screen.getByRole('group', { name: /Signature of the patient/u }),
		).toHaveAccessibleDescription(
			'The signature of the patient is missing: draw it or type the name.',
		);
	});

	test('saves the consent once the name is typed as the signature', () => {
		fireEvent.click(screen.getByRole('radio', { name: 'Type' }));
		fireEvent.change(
			screen.getByRole('textbox', {
				name: 'Type your name as the signature',
			}),
			{ target: { value: 'Mary Jane Collins' } },
		);
		fireEvent.click(
			screen.getByRole('button', { name: 'Save the consent' }),
		);

		expect(
			screen.getByText('Signature saved (example)'),
		).toBeInTheDocument();
	});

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

	test('warns before the session ends, and ends it', () => {
		vi.useFakeTimers();
		fireEvent.click(
			screen.getByRole('button', { name: 'Start the demonstration' }),
		);
		act(() => {
			vi.advanceTimersByTime(5000);
		});

		expect(
			screen.getByRole('alertdialog', {
				name: 'Your session is about to expire',
			}),
		).toBeInTheDocument();

		act(() => {
			vi.advanceTimersByTime(15_000);
		});

		expect(
			screen.getByText('Session closed for inactivity (example)'),
		).toBeInTheDocument();
		expect(
			screen.getByRole('button', { name: 'Start the demonstration' }),
		).toBeInTheDocument();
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
