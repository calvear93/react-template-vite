import {
	addDays,
	Badge,
	Button,
	EmptyState,
	EventCalendar,
	type EventCalendarEvent,
	Field,
	IdleWarning,
	PatientBanner,
	PeriodTimeline,
	ResourceSchedule,
	type ScheduleBlock,
	SegmentedControl,
	SignaturePad,
	type TimelinePeriod,
	toast,
	todayIso,
} from '#libs/ui-core';
import { useState } from 'react';
import { Example } from '../components/example/Example.tsx';
import styles from './clinical.section.module.css';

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

/** The notes of a fake episode, for the banner to have something to scroll over. */
const NOTES = [
	'38-year-old patient, warehouse operator, seen for low back pain of sudden onset while lifting a 20 kg box.',
	'On examination: bilateral lumbar paravertebral spasm, negative Lasègue, no neurological deficit.',
	'Partial work rest for 7 days, analgesia and physiotherapy. Follow-up in one week.',
	'Follow-up: the pain is lower (VAS 3/10). Physiotherapy goes on.',
	'Back to work, with advice on posture and active breaks.',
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

/** A short session to show the warning: it ends 20 s after the last activity, warned at 5 s. */
const DEMO_TIMEOUT = 20_000;
const DEMO_WARN = 15_000;

/**
 * Clinical screens and the session: the patient's banner, a signature, periods on a line of
 * days, a schedule of operating rooms and the warning before a session ends.
 *
 * @returns section
 */
export const ClinicalSection = () => {
	const [view, setView] = useState<'day' | 'week'>('day');
	const [opened, setOpened] = useState('');
	const [isIdleRunning, setIsIdleRunning] = useState(false);
	const [signature, setSignature] = useState<string | null>(null);
	const [signatureError, setSignatureError] = useState<string>();

	return (
		<>
			<Example
				layout='stack'
				note='The patient of the screen, always in sight: name, document (with its button to copy it), age, sex, coverage, episode and alerts. It sticks to the top of what scrolls and folds there to one line: scroll the box. The second one is always folded (compact).'
				title='PatientBanner'
			>
				{/* a screen of its own: it scrolls, and the banner sticks and folds in it */}
				<div className={styles.screen}>
					<PatientBanner
						actions={
							<Button size='sm' variant='outlined'>
								Open record
							</Button>
						}
						birthDate='1988-05-14'
						details={[{ label: 'Bed', value: '304-B' }]}
						documentNumber='A12345678'
						episode='EP-0004512'
						flags={[
							{
								kind: 'fall',
								label: 'Fall risk',
								severity: 'moderate',
							},
							{
								detail: 'Contact precautions since December 2.',
								kind: 'isolation',
								label: 'Contact isolation',
								severity: 'moderate',
							},
							{
								detail: 'Anaphylaxis in 2019. Do not give beta-lactams.',
								kind: 'allergy',
								label: 'Penicillin allergy',
								severity: 'high',
							},
							{ kind: 'other', label: 'Organ donor' },
						]}
						insurance='Medicare'
						name='Mary Jane Collins'
						sex='Female'
					/>
					<h3 className={styles.title}>Progress notes</h3>
					{NOTES.map((note) => (
						<p className={styles.note} key={note}>
							{note}
						</p>
					))}
				</div>
				<PatientBanner
					alerts={<Badge tone='info'>Work accident</Badge>}
					birthDate='2026-03-02'
					compact
					documentNumber='B98765432'
					episode='EP-0004533'
					labels={{ region: 'Folded patient' }}
					name='Thomas Edward Reid'
					sex='Male'
					sticky={false}
				/>
			</Example>

			<Example
				layout='stack'
				note='Sign with the mouse, the pen or the finger; «Type» takes it with the keyboard. It sends a PNG (dark ink, transparent background) and, inside a Field, takes its label and its error.'
				title='SignaturePad'
			>
				<form
					aria-label='Informed consent'
					noValidate
					onSubmit={(event) => {
						event.preventDefault();

						if (!signature) {
							setSignatureError(
								'The signature of the patient is missing: draw it or type the name.',
							);

							return;
						}

						setSignatureError(undefined);
						toast('Signature saved (example)', { tone: 'success' });
					}}
				>
					<Field
						error={signatureError}
						label='Signature of the patient'
						required
					>
						<SignaturePad
							name='signature'
							onValueChange={(dataUrl) => {
								setSignature(dataUrl);
								if (dataUrl) setSignatureError(undefined);
							}}
						/>
					</Field>
					<Button type='submit'>Save the consent</Button>
				</form>
			</Example>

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

			<Example
				note='The warning before a session closes for inactivity, with its countdown. In the demonstration the session lasts 20 seconds without activity and warns at 5: start it and leave the mouse and the keyboard alone.'
				title='IdleWarning'
			>
				<Button
					onClick={() => setIsIdleRunning(!isIdleRunning)}
					variant={isIdleRunning ? 'outlined' : 'solid'}
				>
					{isIdleRunning
						? 'Stop the demonstration'
						: 'Start the demonstration'}
				</Button>
				<IdleWarning
					// a channel of its own: the demonstration never warns a real session
					channel='ui.catalog.idle'
					disabled={!isIdleRunning}
					onSignOut={() => {
						setIsIdleRunning(false);
						toast('Session closed by the person (example)');
					}}
					onTimeout={() => {
						setIsIdleRunning(false);
						toast('Session closed for inactivity (example)', {
							tone: 'warning',
						});
					}}
					timeout={DEMO_TIMEOUT}
					warnBefore={DEMO_WARN}
				/>
			</Example>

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
		</>
	);
};
