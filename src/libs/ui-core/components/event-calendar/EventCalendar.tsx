import { type ComponentProps, useId } from 'react';
import { useLocale } from '../../format/locale.hook.ts';
import { type UiTexts } from '../../i18n/en.ts';
import { useTexts } from '../../i18n/texts.hook.ts';
import { cx } from '../../internal/cx.ts';
import { defined } from '../../internal/defined.ts';
import { mergeRefs } from '../../internal/merge-refs.ts';
import { Button } from '../button/Button.tsx';
import { monthLabel } from '../calendar/calendar.model.ts';
import { SegmentedControl } from '../segmented-control/SegmentedControl.tsx';
import { useEventCalendar } from './event-calendar.hook.ts';
import {
	type EventCalendarEvent,
	type EventCalendarView,
	indexEvents,
	periodDays,
	weekRangeParts,
} from './event-calendar.model.ts';
import { EventCalendarMonth } from './EventCalendarMonth.tsx';
import { EventCalendarWeek } from './EventCalendarWeek.tsx';
import styles from './EventCalendar.module.css';

export type {
	EventCalendarEvent,
	EventCalendarView,
} from './event-calendar.model.ts';

/**
 * An agenda of events (appointments, shifts, medical leaves) by month or by
 * week, with its own toolbar: the period before and after, «Today», the period in
 * words and the month / week switch. `view` and `date` (the day it is anchored
 * on) are its owner's or its own.
 *
 * An event carries its moments as local ISO texts, as the pickers of the kit
 * give them: `YYYY-MM-DD` for a day taken whole (`end` being its last day), or
 * `YYYY-MM-DDTHH:mm` for a time (without `end`, half an hour). A month shows
 * `maxEvents` per day and the rest behind «+n more»; a week places them by their
 * times from `dayStart` to `dayEnd` (more when an event needs it), the all-day
 * ones on top and a line at the time it is. Each event is a button named by its
 * title, its day and its times (`onEventOpen`); with `onSlotSelect`, a press on
 * an empty part of a day, or on an hour of a week, asks for a new one there.
 *
 * The days are a grid with one Tab stop: the arrows move the anchored day, Home
 * and End go to the ends of its week (which starts on the day the locale starts it), PageUp and PageDown to the period before
 * and after. In a narrow place the month shows dots and lists the anchored day
 * under it, and the week scrolls sideways.
 *
 * @example
 * ```tsx
 * <EventCalendar
 *   events={[
 *     { id: '1', title: 'Trauma check-up', start: '2026-12-09T09:30', end: '2026-12-09T10:00', tone: 'info' },
 *     { id: '2', title: 'Medical leave', start: '2026-12-10', end: '2026-12-16', tone: 'warning' },
 *   ]}
 *   onEventOpen={(event) => navigate(`/appointments/${event.id}`)}
 *   onSlotSelect={(moment) => openNewAppointment(moment)}
 * />
 * ```
 *
 * @returns event calendar
 */
export const EventCalendar = <
	E extends EventCalendarEvent = EventCalendarEvent,
>({
	className,
	date,
	dayEnd = 20,
	dayStart = 8,
	defaultDate,
	defaultView = 'month',
	events,
	labels,
	max,
	maxEvents = 3,
	min,
	now,
	onDateChange,
	onEventOpen,
	onSlotSelect,
	onViewChange,
	ref,
	view,
	...props
}: EventCalendarProps<E>) => {
	const titleId = useId();
	const { locale } = useLocale();
	const texts = { ...useTexts().eventCalendar, ...defined(labels) };
	const calendar = useEventCalendar({
		date,
		defaultDate,
		defaultView,
		locale,
		max,
		min,
		now,
		onDateChange,
		onViewChange,
		view,
	});
	const isMonth = calendar.view === 'month';
	const days = periodDays(calendar.view, calendar.date, locale);
	// every event placed once, for the days shown: each cell reads its own day
	const index = indexEvents(events, days[0].date, days.at(-1)?.date ?? '');
	const week = weekRangeParts(days[0].date, locale);
	const shared = {
		date: calendar.date,
		days,
		index,
		isOutOfLimits: calendar.isOutOfLimits,
		labelledBy: titleId,
		locale,
		onDayKeyDown: calendar.handleDayKeyDown,
		onDayPress: calendar.show,
		onEventOpen,
		onSlotSelect,
		texts,
		today: calendar.today,
	};

	return (
		<div
			className={cx(styles.root, className)}
			data-view={calendar.view}
			ref={mergeRefs(calendar.root, ref)}
			{...props}
		>
			<div className={styles.toolbar}>
				<div className={styles.navigation}>
					<Button
						disabled={!calendar.canGoPrevious}
						icon='chevron-left'
						iconOnly
						onClick={calendar.goPrevious}
						size='sm'
						variant='outlined'
					>
						{isMonth ? texts.previousMonth : texts.previousWeek}
					</Button>
					<Button
						disabled={!calendar.canGoNext}
						icon='chevron-right'
						iconOnly
						onClick={calendar.goNext}
						size='sm'
						variant='outlined'
					>
						{isMonth ? texts.nextMonth : texts.nextWeek}
					</Button>
					<Button
						disabled={!calendar.canGoToday}
						onClick={calendar.goToday}
						size='sm'
						variant='outlined'
					>
						{texts.today}
					</Button>
				</div>

				<div
					aria-atomic
					aria-live='polite'
					className={styles.title}
					id={titleId}
				>
					{isMonth
						? monthLabel(
								Number(calendar.date.slice(0, 4)),
								Number(calendar.date.slice(5, 7)),
								locale,
							)
						: texts.weekOf(week.from, week.to)}
				</div>

				<SegmentedControl<EventCalendarView>
					legend={texts.view}
					onValueChange={calendar.setView}
					options={[
						{ label: texts.month, value: 'month' },
						{ label: texts.week, value: 'week' },
					]}
					size='sm'
					value={calendar.view}
				/>
			</div>

			{isMonth ? (
				<EventCalendarMonth maxEvents={maxEvents} {...shared} />
			) : (
				<EventCalendarWeek
					dayEnd={dayEnd}
					dayStart={dayStart}
					moment={calendar.moment}
					{...shared}
				/>
			)}
		</div>
	);
};

export interface EventCalendarProps<
	E extends EventCalendarEvent = EventCalendarEvent,
> extends Omit<ComponentProps<'div'>, 'children'> {
	/**
	 * The events. Their moments are local ISO texts (`YYYY-MM-DD`, or
	 * `YYYY-MM-DDTHH:mm`); one that is no moment, or ends before it starts, is left out.
	 */
	events: readonly E[];
	/** The day the calendar is anchored on (YYYY-MM-DD). Makes it controlled. */
	date?: string;
	/** The last hour a week shows (1 to 24), when no event ends after it. */
	dayEnd?: number;
	/** The first hour a week shows (0 to 23), when no event starts before it. */
	dayStart?: number;
	/** The day it is anchored on at first, uncontrolled (today otherwise). */
	defaultDate?: string;
	/** The view it starts with, uncontrolled. */
	defaultView?: EventCalendarView;
	labels?: Partial<UiTexts['eventCalendar']>;
	/** The last day it goes to (YYYY-MM-DD). */
	max?: string;
	/** How many events a day of a month shows before «+n more». */
	maxEvents?: number;
	/** The first day it goes to (YYYY-MM-DD). */
	min?: string;
	/** The moment of today and of the «now» line, in milliseconds. Default: the clock, every minute. */
	now?: number;
	/** The month or the week. Makes it controlled. */
	view?: EventCalendarView;
	/** Hears the day it is anchored on: a day pressed, a key, the toolbar. */
	onDateChange?: (date: string) => void;
	/** Hears a press on an event (to open it). */
	onEventOpen?: (event: E) => void;
	/**
	 * Hears a press where a new event would go: a day (`YYYY-MM-DD`), or an hour of a
	 * day of a week (`YYYY-MM-DDTHH:mm`). Without it, nothing offers one.
	 */
	onSlotSelect?: (moment: string) => void;
	onViewChange?: (view: EventCalendarView) => void;
}
