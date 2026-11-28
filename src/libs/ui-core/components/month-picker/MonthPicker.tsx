import { type ComponentProps, useRef } from 'react';
import { todayIso } from '../../format/iso-date.ts';
import { useLocale } from '../../format/locale.hook.ts';
import { type UiTexts } from '../../i18n/en.ts';
import { useTexts } from '../../i18n/texts.hook.ts';
import { cx } from '../../internal/cx.ts';
import { defined } from '../../internal/defined.ts';
import { useFieldControl } from '../../internal/field/use-field-control.hook.ts';
import { PickerField } from '../../internal/picker-field/PickerField.tsx';
import { MonthCalendar } from '../calendar/MonthCalendar.tsx';
import { clampPeriod } from '../calendar/period.model.ts';
import { useMonthPicker } from './month-picker.hook.ts';
import { displayIsoMonth, monthPattern } from './month.model.ts';
import styles from './MonthPicker.module.css';

/** A month with a number no day could be: it shows which part is the month. */
const EXAMPLE = '2026-11';

/** A text of the picker with its blanks filled: the shape of a month and a month written so. */
const worded = (
	template: string,
	{ example, format }: { example: string; format: string },
) => template.replace('{format}', format).replace('{example}', example);

/**
 * A month of a year, typed or picked: a period of contributions, of a payroll. The
 * field takes a month as the locale writes it (11/2026 in the United States, 11-2026 in
 * Chile) and puts the separator as the digits come, without ever refusing a
 * key; its button (or Alt + ↓) opens the months of a year to pick one with the
 * pointer or the keyboard, Escape closes them and gives the focus back. What is
 * wrong (not a month, out of `min` / `max`, missing) is said under the field when it
 * is left, and goes as soon as the month is right. A month pasted whole («3/2026»,
 * «2026-03») takes the place of what the field had.
 *
 * Its value is an ISO month (YYYY-MM), or '' while there is no valid one:
 * `onValueChange` gets it and `name` sends it with the form. A reset of its form puts
 * it back to `defaultValue`. `className` goes to the wrapper; every other prop and
 * the `ref` go to the text input.
 *
 * @example
 * ```tsx
 * <Field label='Período de cotización' required>
 *   <MonthPicker name='period' max={todayIso().slice(0, 7)} onValueChange={setPeriod} />
 * </Field>
 * ```
 *
 * @returns month picker
 */
export const MonthPicker = ({
	className,
	defaultValue,
	disabled,
	labels,
	max,
	messages,
	min,
	name,
	onChange,
	onKeyDown,
	onPaste,
	onValueChange,
	ref,
	size = 'md',
	value,
	...props
}: MonthPickerProps) => {
	const { locale } = useLocale();
	const texts = { ...useTexts().monthPicker, ...defined(labels) };
	// how the locale writes a month: the placeholder, and every text that says it
	const { order, separator } = monthPattern(locale);
	const blanks = {
		example: displayIsoMonth(EXAMPLE, locale),
		format: order.map((part) => texts[part]).join(separator),
	};
	const root = useRef<HTMLDivElement>(null);
	const input = useRef<HTMLInputElement>(null);
	const field = useFieldControl(props);
	const month = useMonthPicker({
		blanks,
		defaultValue,
		input,
		limits: { max, min, required: Boolean(field.required) },
		locale,
		messages: { ...useTexts().monthMessages, ...defined(messages) },
		onChange,
		onKeyDown,
		onPaste,
		onValueChange,
		root,
		value,
	});
	const thisMonth = todayIso().slice(0, 7);

	return (
		<PickerField
			className={cx(styles.picker, className)}
			disabled={disabled}
			field={{ ...field, onPaste: month.handlePaste }}
			icon='calendar'
			input={input}
			labels={{ ...texts, format: worded(texts.format, blanks) }}
			message={month.message}
			name={name}
			picker={month}
			placeholder={blanks.format}
			popupClassName={styles.popup}
			ref={ref}
			root={root}
			shortcut={{
				label: texts.thisMonth,
				value: thisMonth,
				disabled:
					clampPeriod(
						thisMonth,
						min ?? thisMonth,
						max ?? thisMonth,
					) !== thisMonth,
			}}
			size={size}
		>
			<MonthCalendar
				focusOnMount
				max={max}
				min={min}
				onValueChange={month.pick}
				value={month.value}
			/>
		</PickerField>
	);
};

export interface MonthPickerProps extends Omit<
	ComponentProps<'input'>,
	'defaultValue' | 'max' | 'min' | 'size' | 'type' | 'value'
> {
	/** The month at first, uncontrolled (YYYY-MM). */
	defaultValue?: string;
	labels?: Partial<UiTexts['monthPicker']>;
	/** The last month that can be chosen (YYYY-MM). */
	max?: string;
	/**
	 * The texts of a wrong month: `{month}` stands for the limit in `min` and `max`, `{format}`
	 * for the shape of a month and `{example}` for a month written so.
	 */
	messages?: Partial<UiTexts['monthMessages']>;
	/** The first month that can be chosen (YYYY-MM). */
	min?: string;
	/** The name the ISO month is sent with. */
	name?: string;
	size?: 'lg' | 'md' | 'sm';
	/** The month, controlled (YYYY-MM, or '' for none). */
	value?: string;
	/** The ISO month, or '' while there is no valid one. */
	onValueChange?: (value: string) => void;
}
