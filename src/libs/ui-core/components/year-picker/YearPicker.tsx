import { type ComponentProps, useRef } from 'react';
import { todayIso } from '../../format/iso-date.ts';
import { type UiTexts } from '../../i18n/en.ts';
import { useTexts } from '../../i18n/texts.hook.ts';
import { cx } from '../../internal/cx.ts';
import { defined } from '../../internal/defined.ts';
import { useFieldControl } from '../../internal/field/use-field-control.hook.ts';
import { PickerField } from '../../internal/picker-field/PickerField.tsx';
import { clampPeriod } from '../calendar/period.model.ts';
import { YearCalendar } from '../calendar/YearCalendar.tsx';
import { useYearPicker } from './year-picker.hook.ts';
import styles from './YearPicker.module.css';

/**
 * A year, typed or picked: the year of a license, of a report. The field takes its
 * four digits; its button (or Alt + ↓) opens the years of a decade to pick one with
 * the pointer or the keyboard, Escape closes them and gives the focus back. What is
 * wrong (not a year, out of `min` / `max`, missing) is said under the field when it
 * is left, and goes as soon as the year is right.
 *
 * Its value is the year (YYYY), or '' while there is no valid one: `onValueChange`
 * gets it and `name` sends it with the form. A reset of its form puts it back to
 * `defaultValue`. `className` goes to the wrapper; every other prop and the `ref` go
 * to the text input.
 *
 * @example
 * ```tsx
 * <Field label='Año de la licencia'>
 *   <YearPicker name='year' min='2000' max={todayIso().slice(0, 4)} />
 * </Field>
 * ```
 *
 * @returns year picker
 */
export const YearPicker = ({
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
	onValueChange,
	ref,
	size = 'md',
	value,
	...props
}: YearPickerProps) => {
	const texts = { ...useTexts().yearPicker, ...defined(labels) };
	const root = useRef<HTMLDivElement>(null);
	const input = useRef<HTMLInputElement>(null);
	const field = useFieldControl(props);
	const year = useYearPicker({
		defaultValue,
		input,
		limits: { max, min, required: Boolean(field.required) },
		messages: { ...useTexts().yearMessages, ...defined(messages) },
		onChange,
		onKeyDown,
		onValueChange,
		root,
		value,
	});
	const thisYear = todayIso().slice(0, 4);

	return (
		<PickerField
			className={cx(styles.picker, className)}
			disabled={disabled}
			field={field}
			icon='calendar'
			input={input}
			labels={texts}
			message={year.message}
			name={name}
			picker={year}
			placeholder={texts.placeholder}
			popupClassName={styles.popup}
			ref={ref}
			root={root}
			shortcut={{
				label: texts.thisYear,
				value: thisYear,
				disabled:
					clampPeriod(thisYear, min ?? thisYear, max ?? thisYear) !==
					thisYear,
			}}
			size={size}
		>
			<YearCalendar
				focusOnMount
				max={max}
				min={min}
				onValueChange={year.pick}
				value={year.value}
			/>
		</PickerField>
	);
};

export interface YearPickerProps extends Omit<
	ComponentProps<'input'>,
	'defaultValue' | 'max' | 'min' | 'size' | 'type' | 'value'
> {
	/** The year at first, uncontrolled (YYYY). */
	defaultValue?: string;
	labels?: Partial<UiTexts['yearPicker']>;
	/** The last year that can be chosen (YYYY). */
	max?: string;
	/** The texts of a wrong year; `{year}` stands for the limit in `min` and `max`. */
	messages?: Partial<UiTexts['yearMessages']>;
	/** The first year that can be chosen (YYYY). */
	min?: string;
	/** The name the year is sent with. */
	name?: string;
	size?: 'lg' | 'md' | 'sm';
	/** The year, controlled (YYYY, or '' for none). */
	value?: string;
	/** The year, or '' while there is no valid one. */
	onValueChange?: (value: string) => void;
}
