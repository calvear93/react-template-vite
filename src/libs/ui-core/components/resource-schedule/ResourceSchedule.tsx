import {
	type ComponentProps,
	type CSSProperties,
	Fragment,
	type ReactNode,
} from 'react';
import { spokenDate } from '../../format/iso-date.ts';
import { useLocale } from '../../format/locale.hook.ts';
import { byLocale } from '../../format/locale.ts';
import { type UiTexts } from '../../i18n/en.ts';
import { useTexts } from '../../i18n/texts.hook.ts';
import { cx } from '../../internal/cx.ts';
import { defined } from '../../internal/defined.ts';
import { HoverCard } from '../hover-card/HoverCard.tsx';
import { chartColor, Legend } from '../legend/Legend.tsx';
import { VisuallyHidden } from '../visually-hidden/VisuallyHidden.tsx';
import { useScheduleNow } from './resource-schedule.hook.ts';
import {
	columnKey,
	hourLines,
	layoutBlocks,
	minutesOf,
	nowMark,
	scheduleDays,
	type ScheduleSpan,
} from './resource-schedule.model.ts';
import styles from './ResourceSchedule.module.css';

/** The head of a day in the week view: «Mon 7». */
const dayHeadFormat = byLocale(
	(locale) =>
		new Intl.DateTimeFormat(locale, {
			day: 'numeric',
			timeZone: 'UTC',
			weekday: 'short',
		}),
);

/** A resource of the schedule: a column (an operating room, a box, a professional). */
export interface ScheduleResource {
	id: string;
	label: string;
	/** A line under its name (a floor, a specialty). */
	detail?: string;
}

/** A category of blocks: its colour, and its name in the legend. */
export interface ScheduleCategory {
	id: string;
	label: string;
	/** Any CSS colour, a token preferably; without it, the chart palette in its place. */
	color?: string;
}

/** A block of time taken in a resource: a surgery, an appointment, a cleaning. */
export interface ScheduleBlock extends ScheduleSpan {
	id: string;
	/** The resource it takes. */
	resourceId: string;
	/** The day, YYYY-MM-DD. */
	date: string;
	/** When it ends, `HH:mm`. */
	end: string;
	/** When it starts, `HH:mm`. */
	start: string;
	/** What it is, its first line. */
	title: string;
	/** What its hover card shows, instead of its title, times, resource and detail. */
	card?: ReactNode;
	/** The id of its category: its colour. */
	category?: string;
	/** A line under its title (the patient, the surgeon). */
	detail?: ReactNode;
}

/** Pixels an hour label keeps from the «now» time, which hides it when closer. */
const NOW_LABEL_CLEARANCE = 14;

/**
 * What takes the place of the grid: `empty`, when there is nothing to draw (no
 * column, or no block in any of them).
 *
 * @param empty - what the schedule was given to show then
 * @param columns - the blocks placed, by column
 * @param days - the days shown
 * @param resources - the resources shown
 *
 * @returns `empty`, or nothing when a column has a block
 */
const placeholderOf = (
	empty: ReactNode,
	columns: ReadonlyMap<string, unknown>,
	days: readonly string[],
	resources: readonly ScheduleResource[],
) =>
	days.some((day) =>
		resources.some((resource) => columns.has(columnKey(day, resource.id))),
	)
		? undefined
		: empty;

/**
 * A schedule of resources: one column per resource (operating rooms, boxes), the hours
 * down the side from `start` to `end` with a line every `step` minutes, and the
 * blocks taken placed by their times. Blocks that overlap in a column share its
 * width; a line marks the time it is now, on today. `view='week'` shows the week of
 * `date` (from its Monday, `days` days), each day with its resources as columns.
 *
 * Each block is a button (a press goes to `onBlockOpen`) with a hover card that
 * shows it whole, also on keyboard focus and with a tap of a touch screen (a
 * second tap, or one outside, puts it away); its colour is its category's, named in
 * the legend above (`categories`). Each column is a list named by its resource
 * and its day: what assistive technology reads is those lists, in order.
 *
 * `empty` takes the place of the grid and the legend when there is nothing to
 * draw: no resources, or no block in the days and resources shown.
 *
 * @example
 * ```tsx
 * <ResourceSchedule
 *   label='Operating rooms, December 7'
 *   date='2026-12-07' start='08:00' end='20:00'
 *   resources={[{ id: 'p1', label: 'Room 1' }, { id: 'p2', label: 'Room 2' }]}
 *   categories={[{ id: 'trauma', label: 'Trauma' }]}
 *   blocks={[{ id: 'c1', resourceId: 'p1', date: '2026-12-07', start: '08:30',
 *     end: '10:00', title: 'Radius osteosynthesis', category: 'trauma' }]}
 *   onBlockOpen={(block) => navigate(`/surgeries/${block.id}`)}
 * />
 * ```
 *
 * @returns resource schedule
 */
export const ResourceSchedule = ({
	blocks,
	categories = [],
	className,
	date,
	days = 7,
	empty,
	end = '20:00',
	hourHeight = 64,
	label,
	labels,
	now,
	onBlockOpen,
	resources,
	start = '08:00',
	step = 60,
	style,
	view = 'day',
	...props
}: ResourceScheduleProps) => {
	const texts = { ...useTexts().resourceSchedule, ...defined(labels) };
	const { locale } = useLocale();
	const moment = useScheduleNow(now);
	const shown = scheduleDays(date, view, days);
	const columns = layoutBlocks(blocks, start, end);
	const mark = nowMark(moment, shown, start, end);
	const placeholder = placeholderOf(empty, columns, shown, resources);
	const hours = ((minutesOf(end) ?? 1440) - (minutesOf(start) ?? 0)) / 60;
	const colorOf = new Map(
		categories.map((category, index) => [
			category.id,
			{
				color: category.color ?? chartColor(index),
				label: category.label,
			},
		]),
	);

	if (placeholder)
		return (
			<section
				aria-label={label}
				className={cx(styles.root, className)}
				data-view={view}
				style={style}
				{...props}
			>
				{placeholder}
			</section>
		);

	return (
		<section
			aria-label={label}
			className={cx(styles.root, className)}
			data-view={view}
			style={
				{
					...style,
					'--ui-schedule-columns': shown.length * resources.length,
					'--ui-schedule-height': `${hours * hourHeight}px`,
					'--ui-schedule-line': `${(hourHeight * Math.max(5, step)) / 60}px`,
				} as CSSProperties
			}
			{...props}
		>
			{categories.length > 0 && (
				<Legend
					className={styles.legend}
					items={categories.map(({ id }) => ({
						color: colorOf.get(id)?.color,
						label: colorOf.get(id)?.label,
					}))}
					label={texts.legend}
				/>
			)}

			<div className={styles.scroll}>
				<div className={styles.grid}>
					{/* the heads repeat what names each column: for the eye */}
					<div
						aria-hidden
						className={styles.corner}
						style={{
							gridRow: view === 'week' ? 'span 2' : undefined,
						}}
					/>
					{view === 'week' &&
						shown.map((day) => (
							<div
								aria-hidden
								className={styles.dayHead}
								data-today={mark?.date === day || undefined}
								key={day}
								style={{
									gridColumn: `span ${resources.length}`,
								}}
							>
								{dayHeadFormat(locale).format(Date.parse(day))}
							</div>
						))}
					{shown.map((day) =>
						resources.map((resource) => (
							<div
								aria-hidden
								className={styles.head}
								key={columnKey(day, resource.id)}
							>
								<span className={styles.headLabel}>
									{resource.label}
								</span>
								{resource.detail && (
									<span className={styles.headDetail}>
										{resource.detail}
									</span>
								)}
							</div>
						)),
					)}

					<div aria-hidden className={styles.axis}>
						{hourLines(start, end, step)
							// an hour next to the «now» time would overlap it
							.filter(
								({ top }) =>
									!mark ||
									(Math.abs(top - mark.top) *
										hours *
										hourHeight) /
										100 >=
										NOW_LABEL_CLEARANCE,
							)
							.map(({ time, top }) => (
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

					{shown.map((day) => (
						<Fragment key={day}>
							{resources.map((resource) => (
								<ul
									aria-label={texts.column(
										resource.label,
										spokenDate(day, locale),
									)}
									className={styles.column}
									key={resource.id}
								>
									{(
										columns.get(
											columnKey(day, resource.id),
										) ?? []
									).map(
										({
											block,
											height,
											lane,
											lanes,
											top,
										}) => {
											const category = block.category
												? colorOf.get(block.category)
												: undefined;
											const time = texts.time(
												block.start,
												block.end,
											);

											return (
												<li
													className={styles.item}
													data-lane={lane}
													data-lanes={lanes}
													key={block.id}
													style={
														{
															'--ui-block-height': `${height}%`,
															'--ui-block-top': `${top}%`,
															'--ui-block-color':
																category?.color,
															'--ui-block-lane':
																lane,
															'--ui-block-lanes':
																lanes,
														} as CSSProperties
													}
												>
													<HoverCard
														content={
															block.card ?? (
																<div
																	className={
																		styles.card
																	}
																>
																	<strong>
																		{
																			block.title
																		}
																	</strong>
																	<span>
																		{time}
																	</span>
																	<span>
																		{texts.column(
																			resource.label,
																			spokenDate(
																				day,
																				locale,
																			),
																		)}
																	</span>
																	{category && (
																		<span>
																			{
																				category.label
																			}
																		</span>
																	)}
																	{
																		block.detail
																	}
																</div>
															)
														}
														openOnTap
														side='right'
													>
														<button
															className={
																styles.block
															}
															onClick={() =>
																onBlockOpen?.(
																	block,
																)
															}
															type='button'
														>
															<span
																className={
																	styles.time
																}
															>
																{time}
															</span>
															<span
																className={
																	styles.title
																}
															>
																{block.title}
															</span>
															{block.detail && (
																<span
																	className={
																		styles.detail
																	}
																>
																	{
																		block.detail
																	}
																</span>
															)}
															{category && (
																<VisuallyHidden>
																	,{' '}
																	{
																		category.label
																	}
																</VisuallyHidden>
															)}
														</button>
													</HoverCard>
												</li>
											);
										},
									)}

									{mark?.date === day && (
										<li
											aria-hidden
											className={styles.now}
											style={{
												insetBlockStart: `${mark.top}%`,
											}}
										/>
									)}
								</ul>
							))}
						</Fragment>
					))}
				</div>
			</div>
		</section>
	);
};

export interface ResourceScheduleProps extends Omit<
	ComponentProps<'section'>,
	'children'
> {
	/** The blocks taken; the ones of a day or a resource not shown are left out. */
	blocks: readonly ScheduleBlock[];
	/** The day shown (or one of the week shown), YYYY-MM-DD. */
	date: string;
	/** Names the schedule («Operating rooms, December 7»). */
	label: string;
	/** The columns, in order. */
	resources: readonly ScheduleResource[];
	/** The categories of the blocks: their colours and the legend. */
	categories?: readonly ScheduleCategory[];
	/** How many days a week shows, from Monday (5 for the working week). */
	days?: number;
	/**
	 * Shown instead of the grid when there is nothing to draw (no resources, or no
	 * block in the days and resources shown): why, and what to do.
	 */
	empty?: ReactNode;
	/** The last hour shown, `HH:mm` (`24:00` for midnight). */
	end?: string;
	/** How tall an hour is, in pixels. */
	hourHeight?: number;
	labels?: Partial<UiTexts['resourceSchedule']>;
	/** The moment of the «now» line, in milliseconds. Default: the clock, every minute. */
	now?: number;
	/** The first hour shown, `HH:mm`. */
	start?: string;
	/** Minutes between the lines of the hours. */
	step?: number;
	/** One day, or the week of `date`. */
	view?: 'day' | 'week';
	/** Hears a press on a block (to open it). */
	onBlockOpen?: (block: ScheduleBlock) => void;
}
