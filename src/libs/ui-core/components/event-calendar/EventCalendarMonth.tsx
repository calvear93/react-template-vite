import { spokenDate } from '../../format/iso-date.ts';
import { Button } from '../button/Button.tsx';
import { weekdayLabels } from '../calendar/calendar.model.ts';
import { Popover } from '../popover/Popover.tsx';
import { type EventCalendarEvent, layoutWeek } from './event-calendar.model.ts';
import {
	DayHead,
	DaySlot,
	type EventCalendarViewProps,
	EventLanes,
	EventList,
} from './EventCalendar.parts.tsx';
import styles from './EventCalendar.module.css';

/**
 * The month of an EventCalendar: six weeks of seven days, each day with its
 * events in lanes (`maxEvents` of them, the rest behind «+n more»), and under the
 * grid the list of the anchored day, which a narrow calendar shows instead of
 * the lanes.
 *
 * @returns month view
 */
export const EventCalendarMonth = <E extends EventCalendarEvent>({
	date,
	days,
	index,
	isOutOfLimits,
	labelledBy,
	locale,
	maxEvents,
	onDayKeyDown,
	onDayPress,
	onEventOpen,
	onSlotSelect,
	texts,
	today,
}: EventCalendarViewProps<E> & { maxEvents: number }) => {
	const month = date.slice(0, 7);
	const selected = spokenDate(date, locale);
	const weeks = Array.from({ length: days.length / 7 }, (_, week) => {
		const weekDays = days.slice(week * 7, week * 7 + 7);

		return {
			days: weekDays,
			layout: layoutWeek(
				weekDays.map((day) => day.date),
				index,
			),
		};
	});

	return (
		<>
			<div
				aria-labelledby={labelledBy}
				className={styles.month}
				role='grid'
			>
				<div aria-hidden className={styles.weekdays}>
					{weekdayLabels(locale).map((name) => (
						<span className={styles.weekday} key={name}>
							{name}
						</span>
					))}
				</div>

				{weeks.map(({ days: weekDays, layout }) => {
					const rows = Math.min(layout.lanes, Math.max(1, maxEvents));

					return (
						<div
							className={styles.week}
							key={weekDays[0].date}
							role='row'
						>
							{weekDays.map((day, column) => {
								const { entries, starts } = layout.days[column];
								const hidden = entries
									.filter(({ lane }) => lane >= rows)
									.map(({ span }) => span);
								const isDisabled = isOutOfLimits(day.date);

								return (
									<div
										aria-selected={day.date === date}
										className={styles.cell}
										data-outside={
											!day.date.startsWith(month) ||
											undefined
										}
										data-today={
											day.date === today || undefined
										}
										key={day.date}
										role='gridcell'
									>
										<DayHead
											className={styles.monthHead}
											day={day}
											entries={entries.map(
												({ span }) => span,
											)}
											isDisabled={isDisabled}
											isSelected={day.date === date}
											isToday={day.date === today}
											locale={locale}
											onDayKeyDown={onDayKeyDown}
											onDayPress={onDayPress}
											texts={texts}
										/>

										{!isDisabled && (
											<DaySlot
												day={day}
												isSelected={day.date === date}
												onDayPress={onDayPress}
												onSlotSelect={onSlotSelect}
												texts={texts}
											/>
										)}

										<EventLanes
											locale={locale}
											onEventOpen={onEventOpen}
											rows={rows}
											starts={starts}
											texts={texts}
										/>

										{hidden.length > 0 && (
											<Popover
												className={styles.more}
												label={texts.moreOn(
													hidden.length,
													day.spoken,
												)}
												renderTrigger={(trigger) => (
													<Button
														{...trigger}
														aria-label={texts.moreOn(
															hidden.length,
															day.spoken,
														)}
														size='sm'
														variant='link'
													>
														{texts.more(
															hidden.length,
														)}
													</Button>
												)}
											>
												<EventList
													locale={locale}
													onEventOpen={onEventOpen}
													spans={hidden}
													texts={texts}
												/>
											</Popover>
										)}
									</div>
								);
							})}
						</div>
					);
				})}
			</div>

			<section
				aria-label={texts.dayEvents(selected)}
				className={styles.agenda}
			>
				<div className={styles.agendaHead}>
					<span className={styles.agendaTitle}>{selected}</span>
					{onSlotSelect && (
						<Button
							icon='plus'
							onClick={() => onSlotSelect(date)}
							size='sm'
							variant='outlined'
						>
							{texts.create}
						</Button>
					)}
				</div>

				{index.has(date) ? (
					<EventList
						locale={locale}
						onEventOpen={onEventOpen}
						spans={index.get(date) ?? []}
						texts={texts}
					/>
				) : (
					<p className={styles.none}>{texts.noEvents}</p>
				)}
			</section>
		</>
	);
};
