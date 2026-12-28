import { useRef } from 'react';
import { HiddenInput } from '../../internal/hidden-input/HiddenInput.tsx';
import { mergeRefs } from '../../internal/merge-refs.ts';
import { type DateRange } from '../calendar/calendar.model.ts';
import {
	DateRangePicker,
	type DateRangePickerProps,
	useDateRangePresets,
} from '../date-range-picker/DateRangePicker.tsx';
import { usePeriodFilter } from './period-filter.hook.ts';
import { presetsFrom } from './period-filter.model.ts';

export { isHalfPeriod } from './period-filter.model.ts';

/**
 * The period of a list read by days, among its filters: a DateRangePicker with the
 * frequent periods, for an application whose day is the one of its server, not the one of
 * the browser (`today`).
 *
 * `whenEmpty` is the period the server reads for none («the last week»): the field
 * shows it and neither `onValueChange` nor its form say it, so the address keeps no period
 * and tomorrow it is the one of tomorrow. It leaves the field when the person enters it, so
 * what they type finds it empty, and is back once they leave it empty.
 *
 * The page hears a period once, whole or cleared, never half typed: from `onValueChange`,
 * or from `startName` and `endName` in a FilterBar that applies by itself, where the field
 * takes two columns when there are two to take.
 *
 * @example
 * ```tsx
 * <FilterBar autoSubmit onSubmit={load}>
 *   <Field label='Period'>
 *     <PeriodFilter startName='from' endName='to' today={data.today} whenEmpty={data.period} />
 *   </Field>
 * </FilterBar>
 * ```
 *
 * @returns period filter
 */
export const PeriodFilter = ({
	defaultValue,
	disabled,
	endName,
	form,
	onBlur,
	onFocus,
	onValueChange,
	presets,
	ref,
	startName,
	today,
	value,
	whenEmpty,
	...props
}: PeriodFilterProps) => {
	const input = useRef<HTMLInputElement>(null);
	const frequent = useDateRangePresets();
	const { choose, chosen, first, handleBlur, handleFocus, shown } =
		usePeriodFilter({
			defaultValue,
			input,
			onBlur,
			onFocus,
			onValueChange,
			value,
			whenEmpty,
		});

	return (
		<>
			<DateRangePicker
				{...props}
				data-period-filter=''
				defaultValue={first}
				disabled={disabled}
				form={form}
				onBlur={handleBlur}
				onFocus={handleFocus}
				onSettle={choose}
				presets={presetsFrom(presets ?? frequent, () => today)}
				ref={mergeRefs(input, ref)}
				value={shown}
			/>
			{startName && (
				<HiddenInput
					disabled={disabled}
					form={form}
					name={startName}
					value={chosen.start}
				/>
			)}
			{endName && (
				<HiddenInput
					disabled={disabled}
					form={form}
					name={endName}
					value={chosen.end}
				/>
			)}
		</>
	);
};

export interface PeriodFilterProps extends Omit<
	DateRangePickerProps,
	'defaultValue' | 'onSettle' | 'onValueChange' | 'value'
> {
	/** The period at first, uncontrolled: the one of the address. One end alone is no period. */
	defaultValue?: DateRange;
	/** The day of the application (YYYY-MM-DD) its frequent periods count from; the one of the browser without it. */
	today?: string;
	/** The period of the person, controlled ('' in both ends for none). */
	value?: DateRange;
	/** The period the list was read with while the person has none: in the field, never sent. */
	whenEmpty?: DateRange;
	/** The period of the person, once whole or cleared (both ends ''). */
	onValueChange?: (value: DateRange) => void;
}
