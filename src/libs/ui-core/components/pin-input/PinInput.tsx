import { type AriaAttributes, useId } from 'react';
import { type UiTexts } from '../../i18n/en.ts';
import { useTexts } from '../../i18n/texts.hook.ts';
import { cx } from '../../internal/cx.ts';
import { defined } from '../../internal/defined.ts';
import { useFieldControl } from '../../internal/field/use-field-control.hook.ts';
import { useFieldGroup } from '../../internal/field/use-field-group.hook.ts';
import { HiddenInput } from '../../internal/hidden-input/HiddenInput.tsx';
import { type PinInputMessages, usePinInput } from './pin-input.hook.ts';
import control from '../../internal/control/control.module.css';
import styles from './PinInput.module.css';

export { type PinInputMessages } from './pin-input.hook.ts';

/** The texts of a PinInput: the name of each box. */
export type PinInputLabels = UiTexts['pinInput'];

/**
 * A short code sent to the person (a verification code, a PIN): one box per
 * character, the focus moving on as it is typed, Backspace going back, the arrows,
 * Home and End between the boxes. A paste fills them all, and so does the browser
 * with a code it read from a message (`autocomplete='one-time-code'`). A box past
 * the first empty one sends the focus to it: the code has no gaps.
 *
 * Inside a Field the group takes its label, and each box its hint, its error and
 * whether it is invalid; each box says which one it is («Digit 2 of 6»).
 * `type='alphanumeric'` takes letters too (in capitals),
 * `mask` hides what is typed. `name` sends the code; a code half typed, or none
 * when `required`, stops the form with what is missing. `onComplete` hears the code
 * once its last box is filled.
 *
 * @example
 * ```tsx
 * <Field label='Verification code' hint='We sent it to your email'>
 *   <PinInput name='otp' required onComplete={verify} />
 * </Field>
 * ```
 *
 * @returns pin input
 */
export const PinInput = ({
	'aria-invalid': ariaInvalid,
	id,
	'aria-describedby': describedBy,
	'aria-label': ariaLabel,
	'aria-labelledby': labelledBy,
	className,
	defaultValue = '',
	disabled = false,
	form,
	labels,
	length = 6,
	mask = false,
	messages,
	name,
	onComplete,
	onValueChange,
	required,
	size = 'md',
	type = 'numeric',
	value,
}: PinInputProps) => {
	const generatedId = useId();
	const messageId = useId();
	const field = useFieldControl({
		'aria-invalid': ariaInvalid,
		id,
		'aria-describedby': describedBy,
		required,
	});
	const kit = useTexts();
	const texts = { ...kit.pinInput, ...defined(labels) };
	const firstId = field.id ?? generatedId;
	const pin = usePinInput({
		defaultValue,
		length,
		messages: { ...kit.pinMessages, ...defined(messages) },
		onComplete,
		onValueChange,
		required: Boolean(field.required),
		type,
		value,
	});
	const nameOf = type === 'numeric' ? texts.digit : texts.character;

	// inside a Field the group is named by its label
	const group = useFieldGroup({
		'aria-label': ariaLabel,
		'aria-labelledby': labelledBy,
	});

	return (
		<>
			<div
				aria-label={ariaLabel}
				aria-labelledby={group.labelledBy}
				className={cx(styles.root, className)}
				data-size={size}
				onBlur={pin.handleBlur}
				role='group'
			>
				{Array.from({ length }, (_, index) => (
					<input
						aria-describedby={cx(
							field['aria-describedby'],
							pin.message && messageId,
						)}
						aria-invalid={
							pin.message ? true : field['aria-invalid']
						}
						aria-label={nameOf(index + 1, length)}
						autoCapitalize={
							type === 'numeric' ? 'off' : 'characters'
						}
						autoComplete={index === 0 ? 'one-time-code' : 'off'}
						className={cx(control.control, styles.box)}
						disabled={disabled}
						id={index === 0 ? firstId : `${firstId}-${index}`}
						inputMode={type === 'numeric' ? 'numeric' : 'text'}
						// a box is its place in the code: its index is what it is
						key={index}
						onChange={(event) => pin.handleChange(index, event)}
						onFocus={(event) => pin.handleFocus(index, event)}
						onInvalid={(event) => {
							// said under the boxes: the browser's bubble would point at one box
							event.preventDefault();
							pin.showMessage();
						}}
						onKeyDown={(event) => pin.handleKeyDown(index, event)}
						onPaste={(event) => pin.handlePaste(index, event)}
						ref={(node) => {
							pin.boxes.current[index] = node;

							if (index === 0) pin.first.current = node;
						}}
						spellCheck={false}
						type={mask ? 'password' : 'text'}
						value={pin.code[index] ?? ''}
					/>
				))}
			</div>
			{name && (
				<HiddenInput
					disabled={disabled}
					form={form}
					name={name}
					value={pin.code}
				/>
			)}
			<span aria-live='polite' className={control.error} id={messageId}>
				{pin.message}
			</span>
		</>
	);
};

export interface PinInputProps {
	'aria-invalid'?: AriaAttributes['aria-invalid'];
	/** The id of the first box: a label points to it. */
	id?: string;
	'aria-describedby'?: string;
	/** The name of the group, outside a Field. */
	'aria-label'?: string;
	'aria-labelledby'?: string;
	className?: string;
	/** The code at first, uncontrolled. */
	defaultValue?: string;
	disabled?: boolean;
	form?: string;
	/** Replaces some of the names of its boxes (`digit`, `character`). */
	labels?: Partial<PinInputLabels>;
	/** How many boxes. */
	length?: number;
	/** Hides what is typed, as a password. */
	mask?: boolean;
	/** Replaces some of its messages (`required`, `incomplete`). */
	messages?: Partial<PinInputMessages>;
	/** The name the code is sent with. */
	name?: string;
	required?: boolean;
	/** The size of the boxes: the height of a control of that size. */
	size?: 'lg' | 'md' | 'sm';
	/** `numeric` takes digits; `alphanumeric` letters too, in capitals. */
	type?: 'alphanumeric' | 'numeric';
	/** The code, controlled. */
	value?: string;
	/** Hears the code once its last box is filled. */
	onComplete?: (code: string) => void;
	/** Hears every change of the code. */
	onValueChange?: (code: string) => void;
}
