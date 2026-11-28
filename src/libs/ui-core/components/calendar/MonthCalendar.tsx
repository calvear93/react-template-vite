import { type ComponentProps, useState } from 'react';
import { todayIso } from '../../format/iso-date.ts';
import { useLocale } from '../../format/locale.hook.ts';
import { type UiTexts } from '../../i18n/en.ts';
import { useTexts } from '../../i18n/texts.hook.ts';
import { defined } from '../../internal/defined.ts';
import { useControllableState } from '../../internal/use-controllable-state.hook.ts';
import {
	addToIsoMonth,
	clampPeriod,
	isoMonthParts,
	monthCells,
	toIsoMonth,
} from './period.model.ts';
import { PeriodGrid } from './PeriodGrid.tsx';

/**
 * A year to pick a month in: its twelve months in rows of three, the year between
 * two arrows. One Tab stop: the arrows move by month, ↑ ↓ by three, Home and End to
 * the ends of the row, PageUp and PageDown by year (with Shift, by ten), Enter or
 * Space pick; a move past December goes on into the next year. Each month is said
 * with its year («November 2026»); the current one is marked for assistive
 * technology too. `min` and `max` (YYYY-MM) limit what can be picked and shown.
 *
 * Its value is an ISO month (YYYY-MM), or '' for none.
 *
 * @example
 * ```tsx
 * <MonthCalendar value={period} onValueChange={setPeriod} max={todayIso().slice(0, 7)} />
 * ```
 *
 * @returns month calendar
 */
export const MonthCalendar = ({
	defaultValue = '',
	focusOnMount = false,
	labels,
	max,
	min,
	onValueChange,
	value,
	...props
}: MonthCalendarProps) => {
	const { locale } = useLocale();
	const texts = { ...useTexts().monthCalendar, ...defined(labels) };
	const thisMonth = todayIso().slice(0, 7);
	const [selected, select] = useControllableState({
		defaultValue,
		onChange: onValueChange,
		value,
	});

	// the months it can show: a century back and ten years ahead, or those of its limits
	const thisYear = Number(thisMonth.slice(0, 4));
	const firstYear = min ? Number(min.slice(0, 4)) : thisYear - 100;
	const lastYear = Math.max(
		firstYear,
		max ? Number(max.slice(0, 4)) : thisYear + 10,
	);
	const lower = min ?? toIsoMonth(firstYear, 1);
	const upper = max ?? toIsoMonth(lastYear, 12);
	const within = (month: string) => clampPeriod(month, lower, upper);

	const [focused, setFocused] = useState(() =>
		within(isoMonthParts(selected) ? selected : thisMonth),
	);
	const [lastSelected, setLastSelected] = useState(selected);

	// a month chosen from outside brings its year into view
	if (selected !== lastSelected) {
		setLastSelected(selected);

		if (isoMonthParts(selected)) setFocused(within(selected));
	}

	const year = Number(focused.slice(0, 4));
	const move = (months: number) =>
		setFocused(within(addToIsoMonth(focused, months)));

	return (
		<PeriodGrid
			{...props}
			cells={monthCells(year, locale).map((cell) => ({
				...cell,
				isCurrent: cell.value === thisMonth,
				isDisabled: cell.value < lower || cell.value > upper,
				isPressed: cell.value === selected,
			}))}
			focused={focused}
			focusOnMount={focusOnMount}
			next={{
				disabled: toIsoMonth(year + 1, 1) > upper,
				label: texts.next,
				onClick: () => move(12),
			}}
			onMove={move}
			onPick={(month) => {
				setFocused(month);
				select(month);
			}}
			page={12}
			previous={{
				disabled: toIsoMonth(year - 1, 12) < lower,
				label: texts.previous,
				onClick: () => move(-12),
			}}
			title={String(year)}
		/>
	);
};

export interface MonthCalendarProps extends Omit<
	ComponentProps<'div'>,
	'children' | 'defaultValue'
> {
	/** The month chosen at first, uncontrolled (YYYY-MM). */
	defaultValue?: string;
	/** Puts the focus on its month when it appears (a list that just opened). */
	focusOnMount?: boolean;
	labels?: Partial<UiTexts['monthCalendar']>;
	/** The last month that can be picked (YYYY-MM). */
	max?: string;
	/** The first month that can be picked (YYYY-MM). */
	min?: string;
	/** The month chosen, controlled (YYYY-MM, or '' for none). */
	value?: string;
	onValueChange?: (value: string) => void;
}
