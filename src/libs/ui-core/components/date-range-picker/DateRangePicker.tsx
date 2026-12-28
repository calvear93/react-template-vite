import { type ComponentProps, useRef } from 'react';
import { datePattern, todayIso } from '../../format/iso-date.ts';
import { useLocale } from '../../format/locale.hook.ts';
import { type UiTexts } from '../../i18n/en.ts';
import { useTexts } from '../../i18n/texts.hook.ts';
import { cx } from '../../internal/cx.ts';
import { defined } from '../../internal/defined.ts';
import { useFieldControl } from '../../internal/field/use-field-control.hook.ts';
import { HiddenInput } from '../../internal/hidden-input/HiddenInput.tsx';
import { PickerField } from '../../internal/picker-field/PickerField.tsx';
import { Button } from '../button/Button.tsx';
import { type DateRange } from '../calendar/calendar.model.ts';
import { Calendar } from '../calendar/Calendar.tsx';
import { useDateRangePicker } from './date-range-picker.hook.ts';
import {
	DATE_RANGE_PERIODS,
	type DateRangePeriod,
	type DateRangePreset,
	displayRange,
	RANGE_SEPARATOR,
} from './date-range.model.ts';
import styles from './DateRangePicker.module.css';

export {
	DATE_RANGE_PERIODS,
	type DateRangePeriod,
	type DateRangePreset,
} from './date-range.model.ts';

/** A period of a month no day could be the number of: it shows which part is which. */
const EXAMPLE = '2026-11-01/2026-11-30';

/** A text of the picker with its blanks filled: the shape of a period and one written so. */
const worded = (
	template: string,
	{ example, format }: { example: string; format: string },
) => template.replace('{format}', format).replace('{example}', example);

/**
 * The periods a list is often filtered by (`DATE_RANGE_PERIODS`), named in the language of
 * the page: the `presets` of a DateRangePicker. `periods` chooses some, in their order.
 *
 * @example
 * ```tsx
 * <DateRangePicker presets={useDateRangePresets()} startName='from' endName='to' />
 * ```
 *
 * @param periods - which periods, in order (default: all four)
 *
 * @returns the presets
 */
export const useDateRangePresets = (
	periods: readonly DateRangePeriod[] = [
		'last7',
		'last30',
		'thisMonth',
		'lastMonth',
	],
): DateRangePreset[] => {
	const names = useTexts().dateRangePresets;

	return periods.map((period) => ({
		label: names[period],
		range: DATE_RANGE_PERIODS[period],
	}));
};

/**
 * A period of days, typed or picked: «desde» and «hasta» of a filter, the days of
 * a leave. The field takes two dates as the locale writes them and shapes itself as the digits
 * come, like a DatePicker; its button (or Alt + ↓) opens a Calendar in range mode,
 * where a first day is the start and a second the end, and `presets` («Last 7
 * days», `useDateRangePresets()`) pick a whole period at once. What is wrong (half a
 * period, an end before the start, out of `min` / `max`, missing) is said under
 * the field when it is left. A period pasted whole («11/1/2026 to 11/30/2026», an
 * ISO interval) takes the place of what the field had.
 *
 * Its value is a `DateRange` of ISO dates, both '' while there is no whole, right
 * period: `onValueChange` gets it, and the form gets its start under `startName`
 * and its end under `endName`. `className` goes to the wrapper; every other prop
 * and the `ref` go to the text input.
 *
 * @example
 * ```tsx
 * <Field label='Report date'>
 *   <DateRangePicker startName='from' endName='to' presets={useDateRangePresets()} max={todayIso()} />
 * </Field>
 * ```
 *
 * @returns date range picker
 */
export const DateRangePicker = ({
	className,
	defaultValue,
	disabled,
	endName,
	labels,
	max,
	messages,
	min,
	onChange,
	onKeyDown,
	onPaste,
	onSettle,
	onValueChange,
	presets = [],
	ref,
	size = 'md',
	startName,
	value,
	...props
}: DateRangePickerProps) => {
	const { locale } = useLocale();
	const texts = { ...useTexts().dateRangePicker, ...defined(labels) };
	// how the locale writes a period: the placeholder, and every text that says it
	const { order, separator } = datePattern(locale);
	const date = order.map((part) => texts[part]).join(separator);
	const blanks = {
		example: displayRange(EXAMPLE, locale),
		format: `${date}${RANGE_SEPARATOR}${date}`,
	};
	const root = useRef<HTMLDivElement>(null);
	const input = useRef<HTMLInputElement>(null);
	const field = useFieldControl(props);
	const period = useDateRangePicker({
		blanks,
		defaultValue,
		input,
		limits: { max, min, required: Boolean(field.required) },
		locale,
		messages: { ...useTexts().dateRangeMessages, ...defined(messages) },
		onChange,
		onKeyDown,
		onPaste,
		onSettle,
		onValueChange,
		root,
		value,
	});
	const today = todayIso();

	return (
		<>
			<PickerField
				className={cx(styles.picker, className)}
				disabled={disabled}
				field={{ ...field, onPaste: period.handlePaste }}
				footerClassName={styles.footer}
				icon='calendar'
				input={input}
				labels={{ ...texts, format: worded(texts.format, blanks) }}
				message={period.message}
				picker={period}
				placeholder={blanks.format}
				popupClassName={styles.popup}
				ref={ref}
				root={root}
				size={size}
			>
				<div className={styles.panel}>
					{presets.length > 0 && (
						<div
							aria-label={texts.presets}
							className={styles.presets}
							role='group'
						>
							{presets.map((preset) => {
								const range = preset.range(today);

								return (
									<Button
										disabled={
											Boolean(min && range.start < min) ||
											Boolean(max && range.end > max)
										}
										key={preset.label}
										onClick={() => period.pickPreset(range)}
										size='sm'
										variant='ghost'
									>
										{preset.label}
									</Button>
								);
							})}
						</div>
					)}
					<Calendar
						focusOnMount
						max={max}
						min={min}
						mode='range'
						onRangeChange={period.pickRange}
						range={period.calendarRange}
					/>
				</div>
			</PickerField>
			{startName && (
				<HiddenInput
					disabled={disabled}
					form={field.form}
					name={startName}
					value={period.range.start}
				/>
			)}
			{endName && (
				<HiddenInput
					disabled={disabled}
					form={field.form}
					name={endName}
					value={period.range.end}
				/>
			)}
		</>
	);
};

export interface DateRangePickerProps extends Omit<
	ComponentProps<'input'>,
	'defaultValue' | 'max' | 'min' | 'name' | 'size' | 'type' | 'value'
> {
	/** The period at first, uncontrolled. */
	defaultValue?: DateRange;
	/** The name its last day is sent with (YYYY-MM-DD). */
	endName?: string;
	labels?: Partial<UiTexts['dateRangePicker']>;
	/** The last day that can be chosen (YYYY-MM-DD). */
	max?: string;
	/**
	 * The texts of a wrong period: `{date}` stands for the limit in `min` and `max`, `{format}`
	 * for the shape of a period and `{example}` for one written so.
	 */
	messages?: Partial<UiTexts['dateRangeMessages']>;
	/** The first day that can be chosen (YYYY-MM-DD). */
	min?: string;
	/** Periods offered whole beside the calendar (`useDateRangePresets()`); none by default. */
	presets?: readonly DateRangePreset[];
	size?: 'lg' | 'md' | 'sm';
	/** The name its first day is sent with (YYYY-MM-DD). */
	startName?: string;
	/** The period, controlled ('' in both ends for none). */
	value?: DateRange;
	/**
	 * The period each time the person writes or picks one whole and right, or empties the
	 * field. Unlike `onValueChange`, never '' for a period half typed: what a filter applies.
	 */
	onSettle?: (value: DateRange) => void;
	/** The period, both ends '' while there is no whole, right one. */
	onValueChange?: (value: DateRange) => void;
}
