import { type KeyboardEvent, useEffect, useRef } from 'react';
import { clampIsoDate, isoDateParts, todayIso } from '../../format/iso-date.ts';
import { useControllableState } from '../../internal/use-controllable-state.hook.ts';
import { useScheduleNow } from '../resource-schedule/resource-schedule.hook.ts';
import {
	canMove,
	type EventCalendarView,
	moveDay,
	movePeriod,
} from './event-calendar.model.ts';

export interface EventCalendarOptions {
	date: string | undefined;
	defaultDate: string | undefined;
	defaultView: EventCalendarView;
	locale: string;
	max: string | undefined;
	min: string | undefined;
	now: number | undefined;
	onDateChange: ((date: string) => void) | undefined;
	onViewChange: ((view: EventCalendarView) => void) | undefined;
	view: EventCalendarView | undefined;
}

/**
 * The state of an EventCalendar: its view and the day it is anchored on (each
 * one its owner's or its own), kept within `min` and `max`, the clock of its
 * «now» line, and the moves of the toolbar and of the keys. The anchored day is
 * the one Tab stop of the grid: a key that moves it takes the focus along, also
 * into another period.
 *
 * @param options - the props of the calendar that decide its state
 *
 * @returns the view, the day, today, and what moves them
 */
export const useEventCalendar = ({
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
}: EventCalendarOptions) => {
	const root = useRef<HTMLDivElement>(null);
	const wantsFocus = useRef(false);
	const moment = useScheduleNow(now);
	const today = todayIso(moment);
	const [shownView, setView] = useControllableState({
		defaultValue: defaultView,
		onChange: onViewChange,
		value: view,
	});
	const [anchor, setAnchor] = useControllableState({
		defaultValue: defaultDate ?? today,
		onChange: onDateChange,
		value: date,
	});
	const current = clampIsoDate(
		isoDateParts(anchor) ? anchor : today,
		min,
		max,
	);

	// the focus follows the day, when a key moved it
	useEffect(() => {
		if (!wantsFocus.current) return;

		wantsFocus.current = false;
		root.current
			?.querySelector<HTMLElement>(`[data-date="${current}"]`)
			?.focus();
	}, [current]);

	// a week wider than its place shows the anchored day, next to the hours
	useEffect(() => {
		const scroller =
			root.current?.querySelector<HTMLElement>('[data-scroller]');
		const column = scroller?.querySelector<HTMLElement>(
			`[data-column="${current}"]`,
		);

		if (
			!scroller ||
			!column ||
			scroller.scrollWidth <= scroller.clientWidth
		)
			return;

		scroller.scrollLeft =
			column.offsetLeft -
			(scroller.querySelector<HTMLElement>('[data-axis]')?.offsetWidth ??
				0);
	}, [current, shownView]);

	const show = (day: string, shouldFocus = false) => {
		const next = clampIsoDate(day, min, max);

		if (next === current) return;

		wantsFocus.current = shouldFocus;
		setAnchor(next);
	};

	const handleDayKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
		const next = moveDay(
			event.key,
			event.currentTarget.dataset.date ?? current,
			shownView,
			event.shiftKey,
			locale,
		);

		if (!next) return;

		event.preventDefault();
		show(next, true);
	};

	return {
		canGoNext: canMove(shownView, current, 1, { locale, max, min }),
		canGoPrevious: canMove(shownView, current, -1, { locale, max, min }),
		canGoToday: today === clampIsoDate(today, min, max),
		date: current,
		handleDayKeyDown,
		moment,
		root,
		setView,
		show,
		today,
		view: shownView,
		goNext: () => show(movePeriod(shownView, current, 1)),
		goPrevious: () => show(movePeriod(shownView, current, -1)),
		goToday: () => show(today),
		isOutOfLimits: (day: string) => day !== clampIsoDate(day, min, max),
	};
};
