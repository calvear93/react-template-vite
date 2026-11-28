import { type ComponentProps, useState } from 'react';
import { todayIso } from '../../format/iso-date.ts';
import { useLocale } from '../../format/locale.hook.ts';
import { type UiTexts } from '../../i18n/en.ts';
import { useTexts } from '../../i18n/texts.hook.ts';
import { defined } from '../../internal/defined.ts';
import { useControllableState } from '../../internal/use-controllable-state.hook.ts';
import {
	addToIsoYear,
	clampPeriod,
	DECADE,
	decadeLabel,
	decadeOf,
	isIsoYear,
	yearCells,
} from './period.model.ts';
import { PeriodGrid } from './PeriodGrid.tsx';

const yearText = (year: number) => String(year).padStart(4, '0');

/**
 * A decade to pick a year in: its ten years in rows of three, the decade between two
 * arrows. One Tab stop: the arrows move by year, ↑ ↓ by three, Home and End to the
 * ends of the row, PageUp and PageDown by decade (with Shift, by century), Enter or
 * Space pick; a move past the last year goes on into the next decade. The current
 * year is marked for assistive technology too. `min` and `max` (YYYY) limit what
 * can be picked and shown.
 *
 * Its value is a year of four digits (YYYY), or '' for none.
 *
 * @example
 * ```tsx
 * <YearCalendar value={year} onValueChange={setYear} max={todayIso().slice(0, 4)} />
 * ```
 *
 * @returns year calendar
 */
export const YearCalendar = ({
	defaultValue = '',
	focusOnMount = false,
	labels,
	max,
	min,
	onValueChange,
	value,
	...props
}: YearCalendarProps) => {
	const { locale } = useLocale();
	const texts = { ...useTexts().yearCalendar, ...defined(labels) };
	const thisYear = todayIso().slice(0, 4);
	const [selected, select] = useControllableState({
		defaultValue,
		onChange: onValueChange,
		value,
	});

	// the years it can show: a century back and ten years ahead, or those of its limits
	const firstYear = min ? Number(min) : Number(thisYear) - 100;
	const lower = yearText(firstYear);
	const upper = yearText(
		Math.max(firstYear, max ? Number(max) : Number(thisYear) + 10),
	);
	const within = (year: string) => clampPeriod(year, lower, upper);

	const [focused, setFocused] = useState(() =>
		within(isIsoYear(selected) ? selected : thisYear),
	);
	const [lastSelected, setLastSelected] = useState(selected);

	// a year chosen from outside brings its decade into view
	if (selected !== lastSelected) {
		setLastSelected(selected);

		if (isIsoYear(selected)) setFocused(within(selected));
	}

	const year = Number(focused);
	const move = (years: number) =>
		setFocused(within(addToIsoYear(focused, years)));

	return (
		<PeriodGrid
			{...props}
			cells={yearCells(year).map((cell) => ({
				...cell,
				isCurrent: cell.value === thisYear,
				isDisabled: cell.value < lower || cell.value > upper,
				isPressed: cell.value === selected,
			}))}
			focused={focused}
			focusOnMount={focusOnMount}
			next={{
				disabled: yearText(decadeOf(year) + DECADE) > upper,
				label: texts.next,
				onClick: () => move(DECADE),
			}}
			onMove={move}
			onPick={(picked) => {
				setFocused(picked);
				select(picked);
			}}
			page={DECADE}
			previous={{
				disabled: yearText(decadeOf(year) - 1) < lower,
				label: texts.previous,
				onClick: () => move(-DECADE),
			}}
			title={decadeLabel(year, locale)}
		/>
	);
};

export interface YearCalendarProps extends Omit<
	ComponentProps<'div'>,
	'children' | 'defaultValue'
> {
	/** The year chosen at first, uncontrolled (YYYY). */
	defaultValue?: string;
	/** Puts the focus on its year when it appears (a list that just opened). */
	focusOnMount?: boolean;
	labels?: Partial<UiTexts['yearCalendar']>;
	/** The last year that can be picked (YYYY). */
	max?: string;
	/** The first year that can be picked (YYYY). */
	min?: string;
	/** The year chosen, controlled (YYYY, or '' for none). */
	value?: string;
	onValueChange?: (value: string) => void;
}
