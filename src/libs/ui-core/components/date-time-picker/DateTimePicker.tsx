import { type ComponentProps, useEffect, useRef } from 'react';
import { datePattern } from '../../format/iso-date.ts';
import { useLocale } from '../../format/locale.hook.ts';
import { type UiTexts } from '../../i18n/en.ts';
import { useTexts } from '../../i18n/texts.hook.ts';
import { cx } from '../../internal/cx.ts';
import { defined } from '../../internal/defined.ts';
import { useFieldControl } from '../../internal/field/use-field-control.hook.ts';
import { PickerField } from '../../internal/picker-field/PickerField.tsx';
import { Calendar } from '../calendar/Calendar.tsx';
import { TimeColumns } from '../time-picker/TimePanels.tsx';
import { useDateTimePicker } from './date-time-picker.hook.ts';
import { displayIsoDateTime, nowIsoDateTime } from './date-time.model.ts';
import styles from './DateTimePicker.module.css';

/** A date and a time no day could be the month of: it shows which part is which. */
const EXAMPLE = '2026-11-25T09:30';

/** A text of the picker with its blanks filled: the shape of a date and a time, and one written so. */
const worded = (
	template: string,
	{ example, format }: { example: string; format: string },
) => template.replace('{format}', format).replace('{example}', example);

/**
 * The panel: the calendar, and beside it the columns of the time. It opens with the
 * focus on its day, whatever part takes it first while it appears.
 *
 * @returns the panel of a DateTimePicker
 */
const Panel = ({
	minuteStep,
	picker,
	texts,
}: {
	minuteStep: number;
	picker: ReturnType<typeof useDateTimePicker>;
	texts: UiTexts['dateTimePicker'];
}) => {
	const panel = useRef<HTMLDivElement>(null);

	// the columns of the time ask for the focus too: the day is the first thing to pick
	useEffect(() => {
		panel.current
			?.querySelector<HTMLElement>('[role="grid"] [tabindex="0"]')
			?.focus();
	}, []);

	return (
		<div className={styles.panel} ref={panel}>
			<Calendar
				max={picker.days.max}
				min={picker.days.min}
				onValueChange={picker.pickDay}
				value={picker.draft.date ?? ''}
			/>
			<div aria-label={texts.time} className={styles.time} role='group'>
				<TimeColumns
					labels={texts}
					max={picker.timeLimits.max}
					min={picker.timeLimits.min}
					minuteStep={minuteStep}
					onPick={picker.pickTime}
					value={picker.draft.time ?? ''}
				/>
			</div>
		</div>
	);
};

/**
 * A date and a time of the day together: when something happened, when it is due.
 * The field takes a date as the locale writes it and hh:mm (24 hours), and puts the
 * separators, the space and the colon as the digits come; its button (or Alt + ↓) opens a calendar with the hours
 * and the minutes beside it. Picking a day keeps the time, picking the minutes ends
 * it; a time picked before a day is for today. «Now» takes this minute.
 *
 * Its value is `YYYY-MM-DDTHH:mm`, the time of the day in the time zone of the app, without a zone:
 * the date and the time as the person said them (`''` while there is no valid one).
 * `min` and `max` are values of the same shape. What is wrong (no time yet, not a
 * date, out of its limits, missing) is said under the field once it is left. A date
 * and a time pasted whole take the place of what the field had. As DatePicker,
 * `className` goes to the wrapper, every other prop and the `ref` to the input, and
 * `onChange` hears what is typed in it; `onValueChange` hears every change.
 *
 * @example
 * ```tsx
 * <Field label='Date and time of the accident' required>
 *   <DateTimePicker name='occurredAt' max={nowIsoDateTime()} onValueChange={setOccurredAt} />
 * </Field>
 * ```
 *
 * @returns date and time picker
 */
export const DateTimePicker = ({
	className,
	defaultValue,
	disabled,
	labels,
	max,
	messages,
	min,
	minuteStep = 5,
	name,
	onChange,
	onKeyDown,
	onPaste,
	onValueChange,
	ref,
	size = 'md',
	value,
	...props
}: DateTimePickerProps) => {
	const { locale } = useLocale();
	const texts = { ...useTexts().dateTimePicker, ...defined(labels) };
	// how the locale writes a date and a time: the placeholder, and every text that says it
	const { order, separator } = datePattern(locale);
	const blanks = {
		example: displayIsoDateTime(EXAMPLE, locale),
		format: `${order.map((part) => texts[part]).join(separator)} ${texts.clock}`,
	};
	const root = useRef<HTMLDivElement>(null);
	const input = useRef<HTMLInputElement>(null);
	const field = useFieldControl(props);
	const picker = useDateTimePicker({
		blanks,
		defaultValue,
		input,
		limits: { max, min, required: Boolean(field.required) },
		locale,
		messages: { ...useTexts().dateTimeMessages, ...defined(messages) },
		onChange,
		onKeyDown,
		onPaste,
		onValueChange,
		root,
		value,
	});
	const now = nowIsoDateTime();

	return (
		<PickerField
			className={cx(styles.picker, className)}
			disabled={disabled}
			field={{ ...field, onPaste: picker.handlePaste }}
			icon='calendar'
			input={input}
			inputClassName={styles.input}
			labels={{ ...texts, format: worded(texts.format, blanks) }}
			message={picker.message}
			name={name}
			picker={picker}
			placeholder={blanks.format}
			popupClassName={styles.popup}
			ref={ref}
			root={root}
			shortcut={{
				disabled: Boolean((min && now < min) || (max && now > max)),
				label: texts.now,
				value: now,
			}}
			size={size}
		>
			<Panel minuteStep={minuteStep} picker={picker} texts={texts} />
		</PickerField>
	);
};

export interface DateTimePickerProps extends Omit<
	ComponentProps<'input'>,
	'defaultValue' | 'max' | 'min' | 'size' | 'type' | 'value'
> {
	/** The value at first, uncontrolled (`YYYY-MM-DDTHH:mm`). */
	defaultValue?: string;
	labels?: Partial<UiTexts['dateTimePicker']>;
	/** The latest value that can be chosen (`YYYY-MM-DDTHH:mm`). */
	max?: string;
	/**
	 * The texts of a wrong value: `{date}` stands for the limit in `min` and `max`, `{format}`
	 * for the shape of a date and a time and `{example}` for one written so.
	 */
	messages?: Partial<UiTexts['dateTimeMessages']>;
	/** The earliest value that can be chosen (`YYYY-MM-DDTHH:mm`). */
	min?: string;
	/** Minutes between the options of the minutes in the panel; any minute can be typed. */
	minuteStep?: number;
	/** The name the value is sent with. */
	name?: string;
	size?: 'lg' | 'md' | 'sm';
	/** The value, controlled (`YYYY-MM-DDTHH:mm`, or '' for none). */
	value?: string;
	/** The value, or '' while there is no valid one. */
	onValueChange?: (value: string) => void;
}
