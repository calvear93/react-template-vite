import { addDays, todayIso } from '../../format/iso-date.ts';
import { nowTime, timeParts, toTime } from '../../format/time.ts';

/** What a block needs to be placed: its column (day and resource) and its times. */
export interface ScheduleSpan {
	id: string;
	resourceId: string;
	/** The day, YYYY-MM-DD. */
	date: string;
	/** When it ends, `HH:mm` (`24:00` for midnight). */
	end: string;
	/** When it starts, `HH:mm`. */
	start: string;
}

/** A block placed in its column: its lane among the ones it overlaps, and its box as shares of the day shown. */
export interface PlacedBlock<B extends ScheduleSpan> {
	block: B;
	/** How tall it is, a share of the hours shown (0 to 100). */
	height: number;
	/** Its lane, from 0. */
	lane: number;
	/** How many lanes its group of overlapping blocks takes. */
	lanes: number;
	/** Where it starts, a share of the hours shown (0 to 100). */
	top: number;
}

/**
 * The minutes since midnight of a time; `24:00` is the end of the day.
 *
 * @param time - `HH:mm`
 *
 * @returns the minutes, or undefined when it is not a time
 */
export const minutesOf = (time: string) => {
	if (time === '24:00') return 1440;

	const parts = timeParts(time);

	return parts && parts.hours * 60 + parts.minutes;
};

/**
 * The days a schedule shows: the day given, or the week it is in (from its
 * Monday, `length` days: 5 for the working week).
 *
 * @param date - a day, YYYY-MM-DD
 * @param view - `day` or `week`
 * @param length - how many days a week shows
 *
 * @returns the days, in order
 */
export const scheduleDays = (
	date: string,
	view: 'day' | 'week',
	length = 7,
) => {
	if (view === 'day') return [date];

	// from Monday whatever the locale: a working week is Monday to Friday everywhere it is asked
	const fromMonday = (new Date(Date.parse(date)).getUTCDay() + 6) % 7;
	const monday = addDays(date, -fromMonday);

	return Array.from({ length }, (_, index) => addDays(monday, index));
};

/**
 * The times of the lines of a schedule: from `start` every `step` minutes, the
 * end included when it falls on one.
 *
 * @param start - the first hour shown, `HH:mm`
 * @param end - the last, `HH:mm` (`24:00` for midnight)
 * @param step - minutes between lines (at least 5)
 *
 * @returns the times and where each one is, a share of the hours shown
 */
export const hourLines = (start: string, end: string, step: number) => {
	const first = minutesOf(start) ?? 0;
	const last = minutesOf(end) ?? 1440;
	const every = Math.max(5, Math.trunc(step));
	const lines: { time: string; top: number }[] = [];

	for (let minutes = first; minutes <= last; minutes += every)
		lines.push({
			time: toTime(Math.trunc(minutes / 60) % 24, minutes % 60),
			top: ((minutes - first) / (last - first)) * 100,
		});

	return lines;
};

/** The key of a column: its day and its resource. */
export const columnKey = (date: string, resourceId: string) =>
	`${date}|${resourceId}`;

/**
 * The blocks placed in their columns. In a column, blocks that overlap share its
 * width: each one in the first lane free when it starts, every block of a group
 * that overlaps as wide as the group has lanes. A block ending when another starts
 * does not overlap it. What is out of the hours shown is cut; a block with times
 * that are not times, that ends before it starts, or that is all out of the hours,
 * is left out.
 *
 * @param blocks - the blocks
 * @param start - the first hour shown, `HH:mm`
 * @param end - the last, `HH:mm`
 *
 * @returns the blocks of each column (by `columnKey`), in the order they start
 */
export const layoutBlocks = <B extends ScheduleSpan>(
	blocks: readonly B[],
	start: string,
	end: string,
) => {
	const first = minutesOf(start) ?? 0;
	const last = minutesOf(end) ?? 1440;
	const span = last - first;
	const columns = new Map<string, PlacedBlock<B>[]>();
	const timed = blocks
		.map((block) => ({
			block,
			from: Math.max(first, minutesOf(block.start) ?? Number.NaN),
			to: Math.min(last, minutesOf(block.end) ?? Number.NaN),
		}))
		.filter(({ from, to }) => to > from)
		.sort((a, b) => a.from - b.from || a.to - b.to);

	for (const each of timed) {
		const key = columnKey(each.block.date, each.block.resourceId);
		const column = columns.get(key) ?? [];

		columns.set(key, column);
		column.push({
			block: each.block,
			height: ((each.to - each.from) / span) * 100,
			lane: 0,
			lanes: 1,
			top: ((each.from - first) / span) * 100,
		});
	}

	for (const column of columns.values()) {
		let group: PlacedBlock<B>[] = [];
		let groupEnd = Number.NEGATIVE_INFINITY;
		// where each lane of the group is free again (a share of the hours)
		let lanesEnd: number[] = [];

		const close = () => {
			for (const placed of group) placed.lanes = lanesEnd.length;
		};

		for (const placed of column) {
			const bottom = placed.top + placed.height;

			if (placed.top >= groupEnd) {
				close();
				group = [];
				lanesEnd = [];
			}

			const free = lanesEnd.findIndex((laneEnd) => laneEnd <= placed.top);

			placed.lane = free === -1 ? lanesEnd.length : free;
			lanesEnd[placed.lane] = bottom;
			group.push(placed);
			groupEnd = Math.max(groupEnd, bottom);
		}

		close();
	}

	return columns;
};

/**
 * Where the «now» line goes: the day it is in the app's time zone, if the schedule shows it, and
 * how far down the hours shown.
 *
 * @param now - the moment, in milliseconds
 * @param days - the days the schedule shows
 * @param start - the first hour shown, `HH:mm`
 * @param end - the last, `HH:mm`
 *
 * @returns the day and a share of the hours shown, or undefined when it is not in sight
 */
export const nowMark = (
	now: number,
	days: readonly string[],
	start: string,
	end: string,
) => {
	const date = todayIso(now);
	const time = nowTime(now);
	const minutes = minutesOf(time) ?? 0;
	const first = minutesOf(start) ?? 0;
	const last = minutesOf(end) ?? 1440;

	if (!days.includes(date) || minutes < first || minutes > last) return;

	return { date, time, top: ((minutes - first) / (last - first)) * 100 };
};
