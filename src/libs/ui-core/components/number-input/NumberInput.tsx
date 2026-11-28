import { type ComponentProps, type CSSProperties, useId } from 'react';
import { type UiTexts } from '../../i18n/en.ts';
import { useTexts } from '../../i18n/texts.hook.ts';
import { cx } from '../../internal/cx.ts';
import { defined } from '../../internal/defined.ts';
import { useFieldControl } from '../../internal/field/use-field-control.hook.ts';
import { HiddenInput } from '../../internal/hidden-input/HiddenInput.tsx';
import { mergeRefs } from '../../internal/merge-refs.ts';
import { Button } from '../button/Button.tsx';
import {
	type NumberInputMessages,
	useNumberInput,
} from './number-input.hook.ts';
import control from '../../internal/control/control.module.css';
import styles from './NumberInput.module.css';

export { type NumberInputMessages } from './number-input.hook.ts';

/** The room the unit takes at the end of the field: its characters, and one more. */
const unitRoom = (unit: string | undefined) =>
	unit
		? ({
				'--ui-number-input-unit': `${unit.length + 1}ch`,
			} as CSSProperties)
		: undefined;

/** What assistive technology says of the value: the number as written, and its unit. */
const valueText = (
	text: string,
	number: number | null,
	unit: string | undefined,
) => (number === null ? undefined : [text, unit].filter(Boolean).join(' '));

/** Whether a number is at a limit, or past it: there is nothing more to step that way. */
const isAt = (number: number | null, limit: number | undefined, sign: -1 | 1) =>
	number !== null && limit !== undefined && sign * (number - limit) >= 0;

/**
 * A number to type: a measure (weight, height, temperature, pressure), a dose, a count.
 * Takes digits, a minus when its limits allow one, and up to `decimals` decimals after the
 * decimal separator of the locale (a comma or a dot typed is taken as it); `unit` is shown at its end and said with its
 * value. ↑ and ↓ move it by `step`, PageUp and PageDown by ten, Home and End to its
 * limits; `stepper` adds − and + buttons (out of the tab order: the keys do the same).
 *
 * A number out of `min` or `max` is never changed behind the person's back: once the
 * field is left it says so, and its form does not go. `onValueChange` gives the number,
 * or `null` while there is none; its form gets it under `name` with a dot (`72.5`).
 * Inside a Field it takes its label, hint and error. An amount of money is an `InputAmount`.
 *
 * @example
 * ```tsx
 * <Field label='Temperature'>
 *   <NumberInput decimals={1} min={34} max={42} step={0.1} unit='°C' unitLabel='degrees' name='temperature' />
 * </Field>
 * ```
 *
 * @returns number input
 */
export const NumberInput = ({
	className,
	decimals = 0,
	defaultValue,
	labels,
	max,
	messages,
	min,
	name,
	onBlur,
	onChange,
	onKeyDown,
	onValueChange,
	ref,
	size = 'md',
	step = 1,
	stepper = false,
	unit,
	unitLabel = unit,
	value,
	...props
}: NumberInputProps) => {
	const messageId = useId();
	const isLocked = Boolean(props.disabled || props.readOnly);
	const field = useNumberInput({
		defaultValue,
		isLocked,
		limits: { decimals, max, min },
		messages,
		onValueChange,
		step,
		unit,
		value,
	});
	const controlProps = useFieldControl({
		...props,
		'aria-invalid': field.message ? true : props['aria-invalid'],
		'aria-describedby': cx(
			props['aria-describedby'],
			field.message && messageId,
		),
	});
	const texts = { ...useTexts().numberInput, ...defined(labels) };

	// the − and + buttons, with `stepper`
	const stepButton = (sign: -1 | 1) =>
		stepper && (
			<Button
				disabled={
					isLocked || isAt(field.number, sign > 0 ? max : min, sign)
				}
				icon={sign > 0 ? 'plus' : 'minus'}
				iconOnly
				onClick={() => field.move(sign * step)}
				size={size}
				tabIndex={-1}
				variant='outlined'
			>
				{sign > 0 ? texts.increment : texts.decrement}
			</Button>
		);

	return (
		<>
			<span className={cx(styles.root, className)}>
				{stepButton(-1)}
				<span className={styles.box} style={unitRoom(unit)}>
					<input
						autoComplete='off'
						inputMode={decimals > 0 ? 'decimal' : 'numeric'}
						type='text'
						{...controlProps}
						aria-valuemax={max}
						aria-valuemin={min}
						aria-valuenow={field.number ?? undefined}
						aria-valuetext={valueText(
							field.text,
							field.number,
							unitLabel,
						)}
						className={cx(
							control.control,
							control[size],
							styles.input,
						)}
						onBlur={(event) => {
							field.handleBlur();
							onBlur?.(event);
						}}
						onChange={(event) => {
							field.handleChange(event);
							onChange?.(event);
						}}
						onKeyDown={(event) => {
							onKeyDown?.(event);
							field.handleKeyDown(event);
						}}
						ref={mergeRefs(field.input, ref)}
						role='spinbutton'
						value={field.text}
					/>
					{unit && (
						<span aria-hidden className={styles.unit}>
							{unit}
						</span>
					)}
				</span>
				{stepButton(1)}
			</span>
			{name && (
				<HiddenInput
					disabled={props.disabled}
					form={props.form}
					name={name}
					value={String(field.number ?? '')}
				/>
			)}
			<span aria-live='polite' className={control.error} id={messageId}>
				{field.message}
			</span>
		</>
	);
};

export interface NumberInputProps extends Omit<
	ComponentProps<'input'>,
	'defaultValue' | 'max' | 'min' | 'size' | 'step' | 'type' | 'value'
> {
	/** How many decimals it takes; 0 (the default) for whole numbers. */
	decimals?: number;
	/** The number it starts with, and goes back to when its form is reset. */
	defaultValue?: number;
	/** Replaces some of the names of its buttons (`decrement`, `increment`). */
	labels?: Partial<UiTexts['numberInput']>;
	/** The largest number accepted. */
	max?: number;
	messages?: Partial<NumberInputMessages>;
	/** The smallest number accepted; a minus is taken only when it is negative or not given. */
	min?: number;
	/** The name the clean number is sent with. */
	name?: string;
	size?: 'lg' | 'md' | 'sm';
	/** What the arrows and the buttons add or take away (1 by default). */
	step?: number;
	/** − and + buttons on its sides. */
	stepper?: boolean;
	/** The unit shown at its end and said with its value: `kg`, `°C`, `mmHg`. */
	unit?: string;
	/** The unit as it is said, when its sign is not (`degrees` for `°C`). */
	unitLabel?: string;
	/** The number; `null` for none. Makes it controlled. */
	value?: number | null;
	/** The number typed, or `null` while there is none. */
	onValueChange?: (value: number | null) => void;
}
