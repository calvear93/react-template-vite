import {
	addDays,
	EmptyState,
	EventCalendar,
	type EventCalendarEvent,
	PeriodTimeline,
	ResourceSchedule,
	type ScheduleBlock,
	SegmentedControl,
	type TimelinePeriod,
	toast,
	todayIso,
} from '#libs/ui-core';
import { useState } from 'react';
import { Example } from '../../components/example/Example.tsx';

const TODAY = todayIso();

/** The agenda of a patient over a fixed month, so the example always has its events. */
const AGENDA: EventCalendarEvent[] = [
	{
		id: 'c1',
		description: 'Box 4, Dr. Reed',
		end: '2026-12-08T10:00',
		start: '2026-12-08T09:30',
		title: 'Trauma follow-up',
		tone: 'info',
	},
	{
		id: 'c2',
		description: 'Gym 2',
		end: '2026-12-08T10:30',
		start: '2026-12-08T09:45',
		title: 'Physiotherapy session',
		tone: 'info',
	},
	{
		id: 'c3',
		start: '2026-12-08T11:00',
		title: 'Wound care',
		tone: 'success',
	},
	{
		id: 'c4',
		end: '2026-12-08T12:20',
		start: '2026-12-08T12:00',
		title: 'Follow-up X-ray',
	},
	{ id: 'f1', start: '2026-12-08', title: 'Public holiday' },
	{
		id: 't1',
		description: 'Emergency room',
		end: '2026-12-10T08:00',
		start: '2026-12-09T20:00',
		title: 'Night shift',
		tone: 'brand',
	},
	{
		id: 'l1',
		allDay: true,
		description: 'Full rest, 7 days',
		end: '2026-12-16',
		start: '2026-12-10',
		title: 'Sick leave',
		tone: 'warning',
	},
	{
		id: 'c5',
		end: '2026-12-17T15:45',
		start: '2026-12-17T15:00',
		title: 'Discharge assessment',
		tone: 'danger',
	},
];

/** The sick leaves and rests of a worker, around today. */
const PERIODS: TimelinePeriod[] = [
	{
		id: 'l1',
		detail: 'Ankle sprain · Dr. Miller',
		end: addDays(TODAY, -62),
		label: 'Sick leave 1',
		start: addDays(TODAY, -76),
		tone: 'info',
	},
	{
		id: 'l2',
		detail: 'Extension · Dr. Miller',
		end: addDays(TODAY, -40),
		label: 'Sick leave 2',
		start: addDays(TODAY, -61),
		tone: 'info',
	},
	{
		id: 'r1',
		detail: 'Partial work rest',
		end: addDays(TODAY, -30),
		label: 'Rest',
		start: addDays(TODAY, -45),
		tone: 'warning',
	},
	{
		id: 'l3',
		detail: 'Acute low back pain · Dr. Brown',
		label: 'Sick leave 3',
		start: addDays(TODAY, -6),
		tone: 'success',
	},
];

const ROOMS = [
	{ id: 'p1', detail: 'Floor 2', label: 'Room 1' },
	{ id: 'p2', detail: 'Floor 2', label: 'Room 2' },
	{ id: 'p3', detail: 'Floor 3', label: 'Room 3' },
	{ id: 'p4', detail: 'Day surgery', label: 'Room 4' },
];

const SPECIALTIES = [
	{ id: 'trauma', label: 'Orthopaedics' },
	{ id: 'general', label: 'General surgery' },
	{ id: 'plastic', label: 'Plastic surgery' },
	{
		id: 'cleaning',
		color: 'var(--ui-color-neutral-400)',
		label: 'Cleaning',
	},
];

/** The surgeries of a day: the same every day (the week view shows them again). */
const surgeriesOf = (date: string, day: number): ScheduleBlock[] => [
	{
		id: `${day}-1`,
		resourceId: 'p1',
		category: 'trauma',
		date,
		detail: 'Dr. Brown · P. Scott',
		end: '10:00',
		start: '08:00',
		title: 'Radius osteosynthesis',
	},
	{
		id: `${day}-2`,
		resourceId: 'p1',
		category: 'cleaning',
		date,
		end: '10:30',
		start: '10:00',
		title: 'Terminal cleaning',
	},
	{
		id: `${day}-3`,
		resourceId: 'p1',
		category: 'trauma',
		date,
		detail: 'Dr. Miller · J. Parker',
		end: '13:00',
		start: '10:30',
		title: 'Knee arthroscopy',
	},
	{
		id: `${day}-4`,
		resourceId: 'p2',
		category: 'general',
		date,
		detail: 'Dr. Collins · M. Foster',
		end: '11:30',
		start: '09:00',
		title: 'Laparoscopic cholecystectomy',
	},
	{
		id: `${day}-5`,
		resourceId: 'p2',
		category: 'general',
		date,
		detail: 'Overbooked',
		end: '12:00',
		start: '11:00',
		title: 'Inguinal hernia repair',
	},
	{
		id: `${day}-6`,
		resourceId: 'p3',
		category: 'plastic',
		date,
		detail: 'Dr. Adams · L. Vance',
		end: '15:30',
		start: '13:00',
		title: 'Skin graft',
	},
	{
		id: `${day}-7`,
		resourceId: 'p4',
		category: 'trauma',
		date,
		detail: 'Dr. Brown · C. Diaz',
		end: '09:45',
		start: '08:30',
		title: 'Hand tendon repair',
	},
	{
		id: `${day}-8`,
		resourceId: 'p4',
		category: 'trauma',
		date,
		end: '17:00',
		start: '14:00',
		title: 'Removal of osteosynthesis material',
	},
];

/** A week of surgeries around today. */
const BLOCKS = Array.from({ length: 15 }, (_, day) =>
	surgeriesOf(addDays(TODAY, day - 7), day),
).flat();

export const PeriodTimelineExample = () => (
	<Example
		layout='stack'
		note='Periods on a line of days: sick leaves and rests of a worker. Those that overlap go on another row; an open one (without an end) runs to the edge. Hover or focus a bar to see its dates. Without periods, empty says why.'
		title='PeriodTimeline'
	>
		<PeriodTimeline
			label='Sick leaves and rests of John Parker'
			periods={PERIODS}
		/>
		<PeriodTimeline
			empty={
				<EmptyState compact title='No sick leaves on record'>
					The sick leaves will show here once they are issued.
				</EmptyState>
			}
			label='Sick leaves and rests of Anna Schmidt'
			periods={[]}
		/>
	</Example>
);

export const ResourceScheduleExample = () => {
	const [view, setView] = useState<'day' | 'week'>('day');

	return (
		<Example
			layout='stack'
			note='A schedule of resources: the operating rooms as columns, the hours down the side, the surgeries by their times (those that overlap share the width), the line of now and the legend of specialties. The week shows each day with its rooms.'
			title='ResourceSchedule'
		>
			<SegmentedControl<'day' | 'week'>
				legend='View'
				onValueChange={setView}
				options={[
					{ label: 'Day', value: 'day' },
					{ label: 'Week', value: 'week' },
				]}
				value={view}
			/>
			<ResourceSchedule
				blocks={BLOCKS}
				categories={SPECIALTIES}
				date={TODAY}
				days={5}
				end='18:00'
				label='Operating rooms'
				onBlockOpen={(block) =>
					toast(`${block.title} (example)`, { tone: 'info' })
				}
				resources={ROOMS}
				start='08:00'
				view={view}
			/>
		</Example>
	);
};

export const EventCalendarExample = () => {
	const [opened, setOpened] = useState('');

	return (
		<Example
			layout='stack'
			note='The agenda of a person by month or by week: appointments, shifts and a sick leave of several days. The arrows go through the days, PageUp and PageDown change the period; on a narrow screen the month shows dots and the list of the chosen day.'
			title='EventCalendar'
		>
			<EventCalendar
				aria-label='Agenda of the patient'
				defaultDate='2026-12-08'
				events={AGENDA}
				onEventOpen={(event) => setOpened(`Open: ${event.title}`)}
				onSlotSelect={(moment) => setOpened(`New event: ${moment}`)}
			/>
			<p aria-live='polite'>{opened}</p>
		</Example>
	);
};
