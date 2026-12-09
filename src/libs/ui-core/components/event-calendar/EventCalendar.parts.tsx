import { type CSSProperties, type KeyboardEvent, useId } from 'react';
import { type UiTexts } from '../../i18n/en.ts';
import { Icon } from '../../icon/Icon.tsx';
import { counted } from '../../internal/counted.ts';
import { cx } from '../../internal/cx.ts';
import { type CalendarDay } from '../calendar/calendar.model.ts';
import {
	type EventCalendarEvent,
	type EventSpan,
	eventStart,
	eventTime,
	eventWhen,
	type WeekSegment,
} from './event-calendar.model.ts';
import styles from './EventCalendar.module.css';

/** The texts of a calendar, with those given over its own. */
export type EventCalendarTexts = UiTexts['eventCalendar'];

/** What a view of the calendar takes from it. */
export interface EventCalendarViewProps<E extends EventCalendarEvent> {
	/** The day the calendar is anchored on: the Tab stop of its grid. */
	date: string;
	/** The days shown, in order. */
	days: readonly CalendarDay[];
	/** The events of each day. */
	index: ReadonlyMap<string, readonly EventSpan<E>[]>;
	/** The id of the period in words, which names the grid. */
	labelledBy: string;
	/** The locale of the page: how its dates are said. */
	locale: string;
	onEventOpen: ((event: E) => void) | undefined;
	onSlotSelect: ((moment: string) => void) | undefined;
	texts: EventCalendarTexts;
	today: string;
	/** Whether a day is out of the limits of the calendar. */
	isOutOfLimits: (day: string) => boolean;
	onDayKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => void;
	onDayPress: (day: string) => void;
}

/**
 * How an event is drawn: a filled `bar` (all day, or several days), a `chip`
 * with a dot and its start (a timed one in a month), a `block` of the hours of
 * a week, or a `row` of a list.
 */
export type EventKind = 'bar' | 'block' | 'chip' | 'row';

/** What each kind shows before the title. */
const timeOf = <E extends EventCalendarEvent>(
	kind: EventKind,
	span: EventSpan<E>,
	texts: EventCalendarTexts,
) => {
	if (kind === 'bar' || kind === 'chip') return eventStart(span);

	return (
		eventTime(span, texts) ?? (kind === 'row' ? texts.allDay : undefined)
	);
};

/**
 * An event of the calendar: a button named by its title, its day and its times,
 * whatever of them it has room to show.
 *
 * @returns event button
 */
export const EventButton = <E extends EventCalendarEvent>({
	kind,
	locale,
	onOpen,
	span,
	texts,
}: {
	kind: EventKind;
	locale: string;
	onOpen: ((event: E) => void) | undefined;
	span: EventSpan<E>;
	texts: EventCalendarTexts;
}) => {
	const { event } = span;
	const descriptionId = useId();
	const time = timeOf(kind, span, texts);

	return (
		<button
			aria-describedby={event.description ? descriptionId : undefined}
			aria-label={texts.event(
				event.title,
				eventWhen(span, texts, locale),
			)}
			className={styles.event}
			data-kind={kind}
			data-tone={event.tone ?? 'neutral'}
			onClick={() => onOpen?.(event)}
			type='button'
		>
			{time && <span className={styles.eventTime}>{time}</span>}
			<span className={styles.eventTitle}>{event.title}</span>
			{event.description && (
				<span
					className={styles.eventDetail}
					// a bar and a chip have no room for it: it is still what describes them
					hidden={kind === 'bar' || kind === 'chip'}
					id={descriptionId}
				>
					{event.description}
				</span>
			)}
		</button>
	);
};

/** How many dots a day shows at most, in a narrow month. */
const MAX_DOTS = 3;

/**
 * The head of a day: its button (the date in words and how many events it has;
 * the Tab stop of the grid when it is the anchored one).
 *
 * @returns day head
 */
export const DayHead = <E extends EventCalendarEvent>({
	className,
	day,
	entries,
	isDisabled,
	isSelected,
	isToday,
	locale,
	onDayKeyDown,
	onDayPress,
	texts,
	weekday,
}: Pick<EventCalendarViewProps<E>, 'onDayKeyDown' | 'onDayPress'> & {
	day: CalendarDay;
	/** The events of the day, for its count; and its dots, in a month. */
	entries: readonly EventSpan<E>[];
	isDisabled: boolean;
	isSelected: boolean;
	isToday: boolean;
	locale: string;
	texts: EventCalendarTexts;
	className?: string;
	/** The short name of the day, in a week. */
	weekday?: string;
}) => (
	<div className={cx(styles.dayHead, className)}>
		<button
			aria-current={isToday ? 'date' : undefined}
			aria-label={texts.day(
				day.spoken,
				entries.length === 0
					? texts.countNone
					: counted(texts.count, entries.length, locale),
			)}
			className={styles.day}
			data-date={day.date}
			disabled={isDisabled}
			onClick={() => onDayPress(day.date)}
			onKeyDown={onDayKeyDown}
			tabIndex={isSelected ? 0 : -1}
			type='button'
		>
			{weekday && <span className={styles.dayName}>{weekday}</span>}
			<span className={styles.dayNumber}>{day.day}</span>
			{!weekday && entries.length > 0 && (
				<span aria-hidden className={styles.dots}>
					{entries.slice(0, MAX_DOTS).map((span) => (
						<span
							className={styles.dot}
							data-tone={span.event.tone ?? 'neutral'}
							key={span.event.id}
							role='presentation'
						/>
					))}
					<span className={styles.count}>{entries.length}</span>
				</span>
			)}
		</button>
	</div>
);

/**
 * What asks for a new event in a day: a button over the whole cell, under its
 * day and its events, so a press on an empty part of it is one on this. Only the
 * one of the anchored day is in the Tab order, and shows its «+».
 *
 * @returns day slot, or nothing when no one listens
 */
export const DaySlot = ({
	day,
	isSelected,
	onDayPress,
	onSlotSelect,
	texts,
}: {
	day: CalendarDay;
	isSelected: boolean;
	onSlotSelect: ((moment: string) => void) | undefined;
	texts: EventCalendarTexts;
	onDayPress: (day: string) => void;
}) =>
	onSlotSelect && (
		<button
			aria-label={texts.createOn(day.spoken)}
			className={styles.daySlot}
			onClick={() => {
				onDayPress(day.date);
				onSlotSelect(day.date);
			}}
			tabIndex={isSelected ? 0 : -1}
			type='button'
		>
			{isSelected && <Icon name='plus' size='sm' />}
		</button>
	);

/**
 * The events that start in a day of a week, each in its lane and as wide as the
 * days it takes (`--ui-ecal-span`): a bar of several days is one button, in the
 * cell of its first day. A day where none starts keeps the room of the lanes.
 *
 * @returns lanes of a day
 */
export const EventLanes = <E extends EventCalendarEvent>({
	locale,
	onEventOpen,
	rows,
	starts,
	texts,
}: {
	locale: string;
	onEventOpen: ((event: E) => void) | undefined;
	/** How many lanes are shown. */
	rows: number;
	starts: readonly WeekSegment<E>[];
	texts: EventCalendarTexts;
}) => {
	const shown = starts.filter((segment) => segment.lane < rows);
	const style = { '--ui-ecal-rows': rows } as CSSProperties;

	if (rows === 0) return;

	if (shown.length === 0)
		return <div aria-hidden className={styles.lanes} style={style} />;

	return (
		<ul className={styles.lanes} style={style}>
			{shown.map(
				({ continuesAfter, continuesBefore, lane, length, span }) => (
					<li
						className={styles.lane}
						data-after={continuesAfter || undefined}
						data-before={continuesBefore || undefined}
						key={span.event.id}
						style={
							{
								'--ui-ecal-lane': lane + 1,
								'--ui-ecal-span': length,
							} as CSSProperties
						}
					>
						<EventButton
							kind={
								span.isAllDay || span.firstDay !== span.lastDay
									? 'bar'
									: 'chip'
							}
							locale={locale}
							onOpen={onEventOpen}
							span={span}
							texts={texts}
						/>
					</li>
				),
			)}
		</ul>
	);
};

/**
 * The events of a day as a list, each with its times and its description: what
 * «+n more» opens, and what a narrow month shows under its grid.
 *
 * @returns list of events
 */
export const EventList = <E extends EventCalendarEvent>({
	locale,
	onEventOpen,
	spans,
	texts,
}: {
	locale: string;
	onEventOpen: ((event: E) => void) | undefined;
	spans: readonly EventSpan<E>[];
	texts: EventCalendarTexts;
}) => (
	<ul className={styles.list}>
		{spans.map((span) => (
			<li className={styles.listItem} key={span.event.id}>
				<EventButton
					kind='row'
					locale={locale}
					onOpen={onEventOpen}
					span={span}
					texts={texts}
				/>
			</li>
		))}
	</ul>
);
