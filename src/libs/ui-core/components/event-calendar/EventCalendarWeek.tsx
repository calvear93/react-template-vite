import { type CSSProperties } from 'react';
import { toTime } from '../../format/time.ts';
import { weekdayLabels } from '../calendar/calendar.model.ts';
import {
	columnKey,
	hourLines,
	layoutBlocks,
	nowMark,
} from '../resource-schedule/resource-schedule.model.ts';
import { VisuallyHidden } from '../visually-hidden/VisuallyHidden.tsx';
import {
	type EventCalendarEvent,
	layoutWeek,
	weekHours,
	weekPieces,
} from './event-calendar.model.ts';
import {
	DayHead,
	DaySlot,
	EventButton,
	type EventCalendarViewProps,
	EventLanes,
} from './EventCalendar.parts.tsx';
import styles from './EventCalendar.module.css';

/**
 * The week of an EventCalendar: a grid of its seven days, each with its all-day
 * events under its head, and under it a column per day with the hours down the
 * side: the timed events by their times (overlapping ones side by side), a line
 * at the time it is on today, and an hour to press for a new event. The hours
 * are those asked for, grown to hold every event of the week.
 *
 * @returns week view
 */
export const EventCalendarWeek = <E extends EventCalendarEvent>({
	date,
	dayEnd,
	days,
	dayStart,
	index,
	isOutOfLimits,
	labelledBy,
	locale,
	moment,
	onDayKeyDown,
	onDayPress,
	onEventOpen,
	onSlotSelect,
	texts,
	today,
}: EventCalendarViewProps<E> & {
	dayEnd: number;
	dayStart: number;
	/** The moment of the «now» line, in milliseconds. */
	moment: number;
}) => {
	const weekdays = weekdayLabels(locale);
	const dates = days.map((day) => day.date);
	const allDay = layoutWeek(dates, index, (span) => span.isLong);
	const pieces = weekPieces(dates, index);
	const hours = weekHours(pieces, dayStart, dayEnd);
	const start = toTime(hours.start, 0);
	const end = toTime(hours.end, 0);
	const columns = layoutBlocks(pieces, start, end);
	const mark = nowMark(moment, dates, start, end);

	return (
		<div className={styles.scroll} data-scroller>
			<div
				className={styles.weekBody}
				style={
					{
						'--ui-ecal-hours': hours.end - hours.start,
					} as CSSProperties
				}
			>
				<div aria-labelledby={labelledBy} role='grid'>
					<div className={styles.weekRow} role='row'>
						<span aria-hidden className={styles.corner} data-axis>
							{allDay.lanes > 0 && texts.allDay}
						</span>

						{days.map((day, column) => {
							const isDisabled = isOutOfLimits(day.date);

							return (
								<div
									aria-selected={day.date === date}
									className={styles.headCell}
									data-column={day.date}
									data-today={day.date === today || undefined}
									key={day.date}
									role='gridcell'
								>
									<DayHead
										className={styles.weekDayHead}
										day={day}
										entries={index.get(day.date) ?? []}
										isDisabled={isDisabled}
										isSelected={day.date === date}
										isToday={day.date === today}
										locale={locale}
										onDayKeyDown={onDayKeyDown}
										onDayPress={onDayPress}
										texts={texts}
										weekday={weekdays[column]}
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
										rows={allDay.lanes}
										starts={allDay.days[column].starts}
										texts={texts}
									/>
								</div>
							);
						})}
					</div>
				</div>

				<div className={styles.times}>
					<div aria-hidden className={styles.axis}>
						{hourLines(start, end, 60).map(({ time, top }) => (
							<span
								className={styles.hour}
								key={top}
								style={{ insetBlockStart: `${top}%` }}
							>
								{time}
							</span>
						))}
						{mark && (
							<span
								className={styles.nowTime}
								style={{ insetBlockStart: `${mark.top}%` }}
							>
								{mark.time}
							</span>
						)}
					</div>

					{days.map((day) => {
						const blocks =
							columns.get(columnKey(day.date, '')) ?? [];

						return (
							<div
								className={styles.column}
								data-today={day.date === today || undefined}
								key={day.date}
							>
								<ul
									aria-label={day.spoken}
									className={styles.events}
								>
									{blocks.length === 0 && (
										<li>
											<VisuallyHidden>
												{texts.noEvents}
											</VisuallyHidden>
										</li>
									)}

									{blocks.map(
										({
											block,
											height,
											lane,
											lanes,
											top,
										}) => (
											<li
												className={styles.item}
												data-lane={lane}
												data-lanes={lanes}
												key={block.id}
												style={
													{
														'--ui-ecal-height': `${height}%`,
														'--ui-ecal-lane': lane,
														'--ui-ecal-top': `${top}%`,
														'--ui-ecal-lanes':
															lanes,
													} as CSSProperties
												}
											>
												<EventButton
													kind='block'
													locale={locale}
													onOpen={onEventOpen}
													span={block.span}
													texts={texts}
												/>
											</li>
										),
									)}

									{mark?.date === day.date && (
										<li
											aria-hidden
											className={styles.now}
											data-now
											style={{
												insetBlockStart: `${mark.top}%`,
											}}
										/>
									)}
								</ul>

								{onSlotSelect &&
									!isOutOfLimits(day.date) &&
									Array.from(
										{ length: hours.end - hours.start },
										(_, hour) => {
											const time = toTime(
												hours.start + hour,
												0,
											);

											return (
												<button
													aria-label={texts.createOn(
														`${day.spoken}, ${time}`,
													)}
													className={styles.hourSlot}
													key={time}
													onClick={() =>
														onSlotSelect(
															`${day.date}T${time}`,
														)
													}
													tabIndex={-1}
													type='button'
												/>
											);
										},
									)}
							</div>
						);
					})}
				</div>
			</div>
		</div>
	);
};
