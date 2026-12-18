import {
	addDays,
	Button,
	Calendar,
	Chip,
	Combobox,
	DatePicker,
	type DateRange,
	DateRangePicker,
	DateTimePicker,
	displayIsoDate,
	Field,
	FileUpload,
	FilterBar,
	Input,
	MonthCalendar,
	MonthPicker,
	MultiSelect,
	nowIsoDateTime,
	PeoplePicker,
	SearchSelect,
	Select,
	shortName,
	spokenDate,
	TimeGrid,
	TimePicker,
	todayIso,
	TreeSelect,
	useDateRangePresets,
	useLocale,
	YearCalendar,
	YearPicker,
} from '#libs/ui-core';
import { useState } from 'react';
import {
	DEMO_CITIES,
	DEMO_PEOPLE,
	type DemoCity,
	type DemoPerson,
	ICD10,
	loadChapter,
} from '../catalog.fixture.ts';
import { Example } from '../components/example/Example.tsx';
import styles from './pickers.section.module.css';

/** A text without accents, in lower case: what a search compares. */
const fold = (text: string) =>
	text.normalize('NFD').replaceAll(/\p{M}/gu, '').toLowerCase();

const findCities = (query: string) => {
	const sought = fold(query);

	return DEMO_CITIES.filter((city) => fold(city.name).includes(sought));
};

/** A search that takes its time, as a real one does; “error” fails. */
const findPeople = async (query: string, signal: AbortSignal) => {
	const sought = fold(query);
	// a plain Promise: Promise.withResolvers is newer than the browser floor
	await new Promise<void>((resolve) => {
		const timer = setTimeout(resolve, 350);

		signal.addEventListener(
			'abort',
			() => {
				clearTimeout(timer);
				resolve();
			},
			{ once: true },
		);
	});

	if (sought === 'error') throw new Error('Demo: the search failed');

	return DEMO_PEOPLE.filter((person) =>
		fold(`${person.name} ${person.email}`).includes(sought),
	);
};

/** The cities of the demo under their region: what a grouped list takes. */
const CITY_GROUPS = [
	{ label: 'Americas', prefix: 'AM' },
	{ label: 'Europe', prefix: 'EU' },
	{ label: 'Asia-Pacific', prefix: 'AP' },
].map(({ label, prefix }) => ({
	label,
	options: DEMO_CITIES.filter(({ code }) => code.startsWith(prefix)).map(
		({ code, name }) => ({ label: name, value: code }),
	),
}));

const STATES = [
	{
		label: 'In progress',
		options: [
			{ label: 'Open', value: 'open' },
			{ label: 'In review', value: 'review' },
			{ label: 'Waiting for documents', value: 'pending' },
		],
	},
	{
		label: 'Finished',
		options: [
			{ label: 'Closed', value: 'closed' },
			{ disabled: true, label: 'Voided', value: 'void' },
		],
	},
];

/** The roles of a user, each with its code: what a compact select shows. */
const ROLES = [
	{
		badge: { text: 'ADM', tone: 'info' as const },
		label: 'Administrator (every module)',
		value: 'admin',
	},
	{
		badge: { text: 'ED', tone: 'success' as const },
		label: 'Editor (writes, does not approve)',
		value: 'editor',
	},
	{
		badge: { text: 'RO', tone: 'neutral' as const },
		label: 'Reader (sees, does not write)',
		value: 'reader',
	},
];

/** The cities as offices, their airport code as the badge. */
const OFFICES = DEMO_CITIES.map(({ code, name }) => ({
	badge: { text: code.slice(3) },
	label: `${code.slice(3)} · ${name}`,
	value: code,
}));

const BadgesExample = () => (
	<Example
		note='An option (or the placeholder) may carry a badge: a short code ahead of its label. With compact the field shows closed only the badges (a MultiSelect at most three and a «+N»), the labels in its tooltip and for screen readers: for a narrow column of a table. Its list shows badge and label.'
		title='Select and MultiSelect: badges and compact'
	>
		<Field label='Role'>
			<Select
				compact
				defaultValue='admin'
				name='role'
				options={ROLES}
				placeholder={{
					badge: { text: 'NO' },
					label: 'No role (sees nothing)',
				}}
			/>
		</Field>
		<Field label='Offices'>
			<MultiSelect
				compact
				defaultValue={['AM-NYC', 'EU-LON']}
				name='offices'
				options={OFFICES}
				placeholder={{ badge: { text: 'All' }, label: 'Every office' }}
				searchable
			/>
		</Field>
		<Field label='Offices (many)'>
			<MultiSelect
				compact
				defaultValue={OFFICES.slice(0, 5).map(({ value }) => value)}
				name='offices-many'
				options={OFFICES}
			/>
		</Field>
		<Field label='Role (with its label)'>
			<Select defaultValue='editor' name='role-full' options={ROLES} />
		</Field>
	</Example>
);

const SelectsExample = () => {
	const [city, setCity] = useState('');
	const [cities, setCities] = useState<readonly string[]>([]);

	return (
		<>
			<Example
				layout='columns'
				note='One option of a long list the application already has: the field opens its list with a search box, accents aside. The groups are only headings.'
				title='SearchSelect'
			>
				<Field hint='Type to filter the list' label='City'>
					<SearchSelect
						clearable
						name='city'
						onValueChange={setCity}
						options={CITY_GROUPS}
						value={city}
					/>
				</Field>
				<Field label='Status of the report'>
					<SearchSelect
						defaultValue='review'
						name='state'
						options={STATES}
					/>
				</Field>
				<p className={styles.status} role='status'>
					{city ? `Code of the city: ${city}` : 'No city chosen'}
				</p>
			</Example>

			<Example
				layout='columns'
				note='Several options at once. Closed, it says what was chosen in one line and how many they are: the field does not grow. A group does not select its options. With searchable it adds a search box.'
				title='MultiSelect'
			>
				<Field label='Statuses'>
					<MultiSelect
						defaultValue={['open', 'review']}
						name='states'
						options={STATES}
					/>
				</Field>
				<Field hint='With a search box' label='Cities'>
					<MultiSelect
						name='cities'
						onValueChange={setCities}
						options={CITY_GROUPS}
						placeholder='All the cities'
						searchable
						value={cities}
					/>
				</Field>
				<p className={styles.status} role='status'>
					{cities.length === 0
						? 'No cities chosen'
						: `Cities chosen: ${cities.length}`}
				</p>
			</Example>
		</>
	);
};

const TimeExample = () => {
	const [time, setTime] = useState('');

	return (
		<Example
			layout='columns'
			note='A time typed (hh:mm in 24 hours: the colon is added as the digits come) or picked in its panel, which can be columns, a list of times or a clock. The step of the minutes can be set; typing takes any minute.'
			title='TimePicker'
		>
			<Field
				hint='Columns of hours and minutes'
				label='Time of the incident'
			>
				<TimePicker name='time' onValueChange={setTime} value={time} />
			</Field>
			<Field
				hint='A list every 30 minutes, from 08:00 to 18:00'
				label='Time of the appointment'
			>
				<TimePicker
					interval={30}
					max='18:00'
					min='08:00'
					name='slot'
					picker='list'
				/>
			</Field>
			<Field hint='A clock, minute by minute' label='Time of the visit'>
				<TimePicker
					defaultValue='14:35'
					minuteStep={1}
					name='seen'
					picker='clock'
				/>
			</Field>
			<p className={styles.status} role='status'>
				{time ? `Time of the incident: ${time}` : 'No time chosen'}
			</p>
		</Example>
	);
};

const CalendarExample = () => {
	const { locale } = useLocale();
	const today = todayIso();
	const [day, setDay] = useState('');

	return (
		<>
			<div className={styles.stack}>
				<Calendar onValueChange={setDay} value={day} />
				<p className={styles.status} role='status'>
					{day
						? `Chosen: ${spokenDate(day, locale)}`
						: 'No day chosen'}
				</p>
			</div>
			<div className={styles.stack}>
				<Calendar
					defaultValue={addDays(today, 3)}
					max={addDays(today, 30)}
					min={today}
				/>
				<p className={styles.status}>Only the next 30 days</p>
			</div>
		</>
	);
};

const RangeExample = () => {
	const { locale } = useLocale();
	const [period, setPeriod] = useState<DateRange>({ end: '', start: '' });

	return (
		<div className={styles.stack}>
			<Calendar mode='range' onRangeChange={setPeriod} range={period} />
			<p className={styles.status} role='status'>
				{period.start
					? `Period: ${displayIsoDate(period.start, locale)} – ${period.end ? displayIsoDate(period.end, locale) : '…'}`
					: 'No period chosen'}
			</p>
		</div>
	);
};

const RangeFiltersExample = () => {
	const [applied, setApplied] = useState('No filters applied');
	const presets = useDateRangePresets();

	return (
		<div className={styles.wide}>
			<FilterBar
				aria-label='Filters by period'
				autoSubmit
				onSubmit={(data) =>
					setApplied(
						`Applied: ${String(data.get('from')) || 'any date'} → ${String(data.get('to')) || 'today'}`,
					)
				}
			>
				<Field label='Report date'>
					<DateRangePicker
						endName='to'
						max={todayIso()}
						presets={presets}
						startName='from'
					/>
				</Field>
			</FilterBar>
			<p className={styles.status} role='status'>
				{applied}
			</p>
		</div>
	);
};

const PeriodFieldsExample = () => {
	const presets = useDateRangePresets();

	return (
		<>
			<Field label='Care period'>
				<DateRangePicker
					endName='to'
					max={todayIso()}
					presets={presets}
					startName='from'
				/>
			</Field>
			<Field label='Without frequent periods'>
				<DateRangePicker endName='until' startName='since' />
			</Field>
		</>
	);
};

const FiltersExample = () => {
	const [applied, setApplied] = useState('No filters applied');

	return (
		<div className={styles.wide}>
			<FilterBar
				aria-label='Filters of the reports'
				autoSubmit
				onSubmit={(data) =>
					setApplied(
						`Applied: “${String(data.get('q'))}” from ${String(data.get('from')) || 'any date'}`,
					)
				}
			>
				<Field label='Search'>
					<Input name='q' type='search' />
				</Field>
				<Field label='From'>
					<DatePicker max={todayIso()} name='from' />
				</Field>
				<Button size='sm' type='reset' variant='ghost'>
					Clear
				</Button>
			</FilterBar>
			<p className={styles.status} role='status'>
				{applied}
			</p>
		</div>
	);
};

const PeopleExample = () => {
	const { locale } = useLocale();
	const [owner, setOwner] = useState<DemoPerson | null>(null);
	const [team, setTeam] = useState<readonly DemoPerson[]>([]);

	return (
		<>
			<div className={styles.stack}>
				<Field
					hint='At least 3 letters of the name or the email. Try “error”.'
					label='Person in charge'
					required
				>
					<PeoplePicker
						name='owner'
						onValueChange={setOwner}
						search={findPeople}
					/>
				</Field>
				<p className={styles.status} role='status'>
					{owner ? `In charge: ${owner.email}` : 'Nobody in charge'}
				</p>
			</div>

			<div className={styles.stack}>
				<Field
					hint='Each person picked is added to the list'
					label='Add to the team'
				>
					<PeoplePicker
						clearOnPick
						onValueChange={(person) => {
							if (person && !team.includes(person))
								setTeam([...team, person]);
						}}
						search={findPeople}
					/>
				</Field>
				<ul aria-label='Team' className={styles.team}>
					{team.map((person) => (
						<li key={person.email}>
							<Chip
								onRemove={() =>
									setTeam(
										team.filter(
											(other) => other !== person,
										),
									)
								}
							>
								{shortName(person.name, {}, locale)}
							</Chip>
						</li>
					))}
				</ul>
			</div>
		</>
	);
};

/**
 * The pickers of the kit: dates, times, searches that find one of many, and files.
 *
 * @returns section
 */
export const PickersSection = () => {
	const today = todayIso();
	const [city, setCity] = useState<DemoCity | null>(null);
	const [progress, setProgress] = useState<number>();

	return (
		<>
			<Example
				note='A month to pick a day from. A single Tab stop: the arrows move by day and by week, Home and End to the ends of the week, Page Up and Page Down by month (with Shift, by year).'
				title='Calendar'
			>
				<CalendarExample />
			</Example>

			<Example
				layout='columns'
				note='The date is typed as the language of the page writes it (its separators are added as the digits come) or picked: the button or Alt + ↓ open the calendar, Escape closes it. What is wrong is said when the field is left.'
				title='DatePicker'
			>
				<Field
					hint='From today on'
					label='Date of the appointment'
					required
				>
					<DatePicker min={today} name='appointment' />
				</Field>
				<Field label='Date of birth'>
					<DatePicker
						autoComplete='bday'
						defaultValue='1990-05-17'
						max={today}
						name='birth'
					/>
				</Field>
				<Field label='Compact'>
					<DatePicker size='sm' />
				</Field>
				<Field label='Disabled'>
					<DatePicker defaultValue={today} disabled />
				</Field>
			</Example>

			<Example
				note='In a FilterBar that applies by itself: the text waits until the typing stops; the date applies as soon as it is valid or picked.'
				title='DatePicker in filters'
			>
				<FiltersExample />
			</Example>

			<Example
				note='With mode="range" the first day is the start and the second the end; while the end is missing, the day under the pointer or the focus previews the period.'
				title='Calendar: period'
			>
				<RangeExample />
			</Example>

			<Example
				layout='columns'
				note='Typed as two dates in the shape of the language, or picked in the calendar; the frequent periods pick a whole one. It sends its start and its end with its form.'
				title='DateRangePicker'
			>
				<PeriodFieldsExample />
			</Example>

			<Example
				note='In a FilterBar that applies by itself: the period applies once it is whole; a half one waits.'
				title='DateRangePicker in filters'
			>
				<RangeFiltersExample />
			</Example>

			<Example
				layout='columns'
				note='A date and a time together: typed in the shape of the language and hh:mm, or picked in the calendar with the hours beside it. Picking the day keeps the time; the minutes close the panel. «Now» takes this minute.'
				title='DateTimePicker'
			>
				<Field label='Date and time of the accident' required>
					<DateTimePicker max={nowIsoDateTime()} name='occurredAt' />
				</Field>
				<Field label='Next dose'>
					<DateTimePicker
						min={nowIsoDateTime()}
						minuteStep={15}
						name='nextDose'
					/>
				</Field>
			</Example>

			<Example
				note='The times of an agenda: one is chosen with a press or the arrows, which skip the taken ones. A taken time is crossed out and said as such.'
				title='TimeGrid'
			>
				<TimeGrid
					end='13:00'
					hint='Appointments of 20 minutes'
					interval={20}
					legend='Available times'
					name='appointmentTime'
					required
					start='08:00'
					unavailable={['08:20', '09:00', '09:20', '11:40']}
				/>
			</Example>

			<Example
				layout='columns'
				note='A month of a year or a year alone, typed or picked in a grid: the arrows move, PageUp and PageDown change the year or the decade. The foot picks the current month or year.'
				title='MonthPicker and YearPicker'
			>
				<Field label='Contribution period'>
					<MonthPicker max={todayIso().slice(0, 7)} name='period' />
				</Field>
				<Field label='Year of the license'>
					<YearPicker
						max={todayIso().slice(0, 4)}
						min='2000'
						name='licenseYear'
					/>
				</Field>
			</Example>

			<Example
				note='The grids of MonthPicker and YearPicker, in sight: for a panel that picks a period without opening anything.'
				title='MonthCalendar and YearCalendar'
			>
				<MonthCalendar
					defaultValue={todayIso().slice(0, 7)}
					max={todayIso().slice(0, 7)}
				/>
				<YearCalendar
					defaultValue={todayIso().slice(0, 4)}
					max={todayIso().slice(0, 4)}
				/>
			</Example>

			<Example
				layout='columns'
				note='Searches among many options while it is typed in. The focus never leaves the box: the arrows go through the list, Enter picks, Escape closes only the list.'
				title='Combobox'
			>
				<div className={styles.stack}>
					<Field hint='At least 2 letters' label='City'>
						<Combobox
							getKey={(item) => item.code}
							getLabel={(item) => item.name}
							name='city'
							onValueChange={setCity}
							search={findCities}
						/>
					</Field>
					<p className={styles.status} role='status'>
						{city ? `City code: ${city.code}` : 'No city picked'}
					</p>
				</div>
			</Example>

			<Example
				layout='columns'
				note='A Combobox of people: the initials, the name with what was searched standing out, the email and a detail (a team, an ID). It keeps who is picked, or with clearOnPick adds people to a list.'
				title='PeoplePicker'
			>
				<PeopleExample />
			</Example>

			<TimeExample />

			<SelectsExample />

			<BadgesExample />

			<Example
				layout='columns'
				note='A node of a hierarchy in a field: the tree opens under it, with a search that keeps what matches with what is above it. With checkable several are checked and the field names the topmost.'
				title='TreeSelect'
			>
				<Field label='Diagnosis'>
					<TreeSelect
						clearable
						name='diagnosis'
						nodes={ICD10}
						searchable
					/>
				</Field>
				<Field label='Chapters'>
					<TreeSelect
						checkable
						loadChildren={loadChapter}
						name='chapters'
						nodes={ICD10}
					/>
				</Field>
			</Example>

			<Example
				layout='stack'
				note='A file that was asked for: it says which document and what it must be before the attempt. Dropping the file on it is a shortcut; the button does it all. maxSize refuses a heavy file; the app uploads the file and tells how far it is with progress.'
				title='FileUpload'
			>
				<FileUpload
					accept='.pdf,image/*'
					label='Medical certificate'
					maxSize={5 * 1024 * 1024}
					name='license'
					onValueChange={(file) => setProgress(file ? 40 : undefined)}
					progress={progress}
					required
					requirements='A PDF or an image, up to 5 MB'
				/>
				<FileUpload
					accept='.csv'
					label='List of branches'
					name='branches'
					requirements='Optional. A CSV with one branch per row'
				/>
				<FileUpload
					error='The file is larger than 5 MB. Upload a smaller one.'
					label='Proof of payment'
					name='certificate'
					requirements='A PDF, up to 5 MB'
				/>
			</Example>

			<Example
				note='Several files: each one chosen or dropped joins the list with its size and can be taken away; those not accepted say why, and the rest are taken.'
				title='FileUpload: several files'
			>
				<FileUpload
					accept='.pdf,image/*'
					label='Exams'
					maxFiles={5}
					maxSize={5 * 1024 * 1024}
					multiple
					name='exams'
					requirements='PDFs or images, up to 5 files of 5 MB'
				/>
			</Example>
		</>
	);
};
