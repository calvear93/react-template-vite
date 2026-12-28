import {
	addDays,
	Button,
	Calendar,
	DatePicker,
	type DateRange,
	DateRangePicker,
	DateTimePicker,
	displayIsoDate,
	Field,
	FilterBar,
	Input,
	MonthCalendar,
	MonthPicker,
	nowIsoDateTime,
	PeriodFilter,
	spokenDate,
	TimeGrid,
	TimePicker,
	todayIso,
	useDateRangePresets,
	useLocale,
	YearCalendar,
	YearPicker,
} from '#libs/ui-core';
import { useState } from 'react';
import { Example } from '../../components/example/Example.tsx';
import styles from './dates.examples.module.css';

export const TimeExample = () => {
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

export const CalendarDemoExample = () => (
	<Example
		note='A month to pick a day from. A single Tab stop: the arrows move by day and by week, Home and End to the ends of the week, Page Up and Page Down by month (with Shift, by year).'
		title='Calendar'
	>
		<CalendarExample />
	</Example>
);

export const DatePickerExample = () => {
	const today = todayIso();

	return (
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
	);
};

export const DatePickerInFiltersExample = () => (
	<Example
		note='In a FilterBar that applies by itself: the text waits until the typing stops; the date applies as soon as it is valid or picked.'
		title='DatePicker in filters'
	>
		<FiltersExample />
	</Example>
);

export const CalendarPeriodExample = () => (
	<Example
		note='With mode="range" the first day is the start and the second the end; while the end is missing, the day under the pointer or the focus previews the period.'
		title='Calendar: period'
	>
		<RangeExample />
	</Example>
);

export const DateRangePickerExample = () => (
	<Example
		layout='columns'
		note='Typed as two dates in the shape of the language, or picked in the calendar; the frequent periods pick a whole one. It sends its start and its end with its form.'
		title='DateRangePicker'
	>
		<PeriodFieldsExample />
	</Example>
);

export const DateRangePickerInFiltersExample = () => (
	<Example
		note='In a FilterBar that applies by itself: the period applies once it is whole; a half one waits.'
		title='DateRangePicker in filters'
	>
		<RangeFiltersExample />
	</Example>
);

/** The day of the server of the example, not the one of the browser. */
const SERVER_DAY = '2026-11-30';
/** What that server reads when it is asked for no period. */
const LAST_WEEK = { end: SERVER_DAY, start: '2026-11-24' };

const PeriodDemo = () => {
	const { locale } = useLocale();
	const [{ from, to }, setApplied] = useState({ from: '', to: '' });

	return (
		<div className={styles.wide}>
			<FilterBar
				aria-label='Filters of the orders'
				autoSubmit
				onSubmit={(data) =>
					setApplied({
						from: String(data.get('from')),
						to: String(data.get('to')),
					})
				}
			>
				<Field label='Period'>
					<PeriodFilter
						endName='to'
						startName='from'
						today={SERVER_DAY}
						whenEmpty={LAST_WEEK}
					/>
				</Field>
				<Field label='Order'>
					<Input name='order' type='search' />
				</Field>
			</FilterBar>
			<p className={styles.status} role='status'>
				{from
					? `Applied: ${displayIsoDate(from, locale)} → ${displayIsoDate(to, locale)}`
					: 'No period: the server reads the last week'}
			</p>
		</div>
	);
};

export const PeriodFilterExample = () => (
	<Example
		note='The period of a list whose day is the one of the server. The field shows the period read for none, without sending it: it empties when it is entered and is back when it is left empty. A period applies once, when it is whole or cleared.'
		title='PeriodFilter'
	>
		<PeriodDemo />
	</Example>
);

export const DateTimePickerExample = () => (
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
);

export const TimeGridExample = () => (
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
);

export const MonthPickerExample = () => (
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
);

export const MonthCalendarExample = () => (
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
);
