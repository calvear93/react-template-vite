import { type ComponentProps, type CSSProperties, type ReactNode } from 'react';
import { displayIsoDate, todayIso } from '../../format/iso-date.ts';
import { useLocale } from '../../format/locale.hook.ts';
import { type UiTexts } from '../../i18n/en.ts';
import { useTexts } from '../../i18n/texts.hook.ts';
import { counted } from '../../internal/counted.ts';
import { cx } from '../../internal/cx.ts';
import { defined } from '../../internal/defined.ts';
import { type Tone } from '../../internal/tone.ts';
import { Tooltip } from '../tooltip/Tooltip.tsx';
import { VisuallyHidden } from '../visually-hidden/VisuallyHidden.tsx';
import {
	axisTicks,
	offsetOf,
	type PeriodSpan,
	placePeriods,
	timelineAxis,
} from './period-timeline.model.ts';
import styles from './PeriodTimeline.module.css';

/** A period of the timeline: a sick leave, a rest, an absence. */
export interface TimelinePeriod extends PeriodSpan {
	id: string;
	/** What it is: inside its bar, and the start of what is said of it. */
	label: string;
	/** Its first day, YYYY-MM-DD. */
	start: string;
	/** More for its tooltip (a diagnosis, who issued it). */
	detail?: ReactNode;
	/** Its last day, YYYY-MM-DD, included; without one it goes on (still open). */
	end?: string;
	/** Its colour, by what it says (`neutral` by default); its label says it in words too. */
	tone?: Tone | 'brand';
}

/**
 * Periods on a line of days, as a Gantt of one subject: the sick leaves or the
 * rests of a worker, each a bar from its first to its last day, an open one
 * (without an end) running on to the edge. Periods that overlap go one under the
 * other; a mark says where today is; the axis names the months (or the Mondays,
 * for less than two months). Hover or keyboard focus on a bar shows its dates
 * and days. Without periods, `empty` takes the place of the line.
 *
 * The bars are an ordered list of buttons, each named with its whole text (its
 * label, its dates, its days, whether it is still open): what assistive
 * technology reads is that list, the keyboard reaches each tooltip, a press goes
 * to `onPeriodSelect`, and the colour of a tone is never the only sign.
 *
 * @example
 * ```tsx
 * <PeriodTimeline label='Leaves of the worker' periods={[
 *   { id: '1', label: 'Sick leave 1', start: '2026-09-02', end: '2026-09-16', tone: 'info' },
 *   { id: '2', label: 'Rest', start: '2026-11-20', tone: 'warning' },
 * ]} />
 * ```
 *
 * @returns period timeline
 */
export const PeriodTimeline = ({
	className,
	empty,
	from,
	label,
	labels,
	onPeriodSelect,
	periods,
	style,
	to,
	today = todayIso(),
	...props
}: PeriodTimelineProps) => {
	const { locale } = useLocale();
	const texts = { ...useTexts().periodTimeline, ...defined(labels) };
	const dayCount = (days: number) => counted(texts.days, days, locale);
	const axis = timelineAxis(periods, today, { from, to });
	const { lanes, placed } = placePeriods(periods, axis, today);
	const now = offsetOf(today, axis) + 50 / axis.days;
	const isTodayShown = today >= axis.start && today <= axis.end;

	if (periods.length === 0 && empty)
		return (
			<div
				className={cx(styles.root, className)}
				style={style}
				{...props}
			>
				{empty}
			</div>
		);

	return (
		<div
			className={cx(styles.root, className)}
			style={{ ...style, '--ui-period-lanes': lanes } as CSSProperties}
			{...props}
		>
			<div className={styles.chart}>
				<div aria-hidden className={styles.axis}>
					{axisTicks(axis, locale).map((tick) => (
						<span
							className={styles.tick}
							key={tick.date}
							style={{ insetInlineStart: `${tick.left}%` }}
						>
							{tick.label}
						</span>
					))}
				</div>

				<ol aria-label={label} className={styles.bars}>
					{placed.map(
						({ days, isOpen, lane, left, period, width }) => {
							const when = isOpen
								? texts.since(
										displayIsoDate(period.start, locale),
									)
								: texts.range(
										displayIsoDate(period.start, locale),
										displayIsoDate(period.end, locale),
									);

							return (
								<li
									className={styles.item}
									data-open={isOpen || undefined}
									data-tone={period.tone ?? 'neutral'}
									key={period.id}
									style={
										{
											'--ui-period-lane': lane,
											'--ui-period-left': `${left}%`,
											'--ui-period-width': `${width}%`,
										} as CSSProperties
									}
								>
									<Tooltip
										content={
											<span className={styles.tip}>
												<strong>{period.label}</strong>
												<span>{when}</span>
												<span>{dayCount(days)}</span>
												{period.detail}
											</span>
										}
										describes={false}
									>
										{/* a button: the keyboard reaches its tooltip, and it opens the period */}
										<button
											aria-label={`${period.label}: ${when}, ${dayCount(days)}`}
											className={styles.bar}
											onClick={() =>
												onPeriodSelect?.(period)
											}
											type='button'
										>
											<span
												aria-hidden
												className={styles.text}
											>
												{period.label}
											</span>
										</button>
									</Tooltip>
								</li>
							);
						},
					)}
				</ol>

				{isTodayShown && (
					<div
						aria-hidden
						className={styles.today}
						style={{ insetInlineStart: `${now}%` }}
					>
						<span className={styles.todayLabel}>{texts.today}</span>
					</div>
				)}
			</div>

			{isTodayShown && (
				<VisuallyHidden>
					{texts.today}: {displayIsoDate(today, locale)}
				</VisuallyHidden>
			)}
		</div>
	);
};

export interface PeriodTimelineProps extends Omit<
	ComponentProps<'div'>,
	'children'
> {
	/** Names the list of periods («Leaves of the worker»). */
	label: string;
	periods: readonly TimelinePeriod[];
	/** Shown instead of the line when there are no periods: why, and what to do. */
	empty?: ReactNode;
	/** The first day of the axis, YYYY-MM-DD. Default: a little before the first period. */
	from?: string;
	labels?: Partial<UiTexts['periodTimeline']>;
	/** The last day of the axis, YYYY-MM-DD. Default: a little after the last end or today. */
	to?: string;
	/** Today, YYYY-MM-DD: its mark, and the end of the days of an open period. Default: today in the app's time zone. */
	today?: string;
	/** Hears a press on a period (to open its record). */
	onPeriodSelect?: (period: TimelinePeriod) => void;
}
