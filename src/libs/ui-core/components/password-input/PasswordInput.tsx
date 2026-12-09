import { type ComponentProps, useRef } from 'react';
import { type UiTexts } from '../../i18n/en.ts';
import { useTexts } from '../../i18n/texts.hook.ts';
import { Icon } from '../../icon/Icon.tsx';
import { cx } from '../../internal/cx.ts';
import { defined } from '../../internal/defined.ts';
import { useFieldControl } from '../../internal/field/use-field-control.hook.ts';
import { mergeRefs } from '../../internal/merge-refs.ts';
import { usePasswordInput } from './password-input.hook.ts';
import control from '../../internal/control/control.module.css';
import styles from './PasswordInput.module.css';

/**
 * A password: the text control of the kit with a button inside it that shows
 * what was typed, and hides it again. The button is a toggle named «Show
 * password» that says whether it is pressed; it never submits the form, and
 * pressed with the pointer it leaves the focus and the caret where they were.
 * While the field has the focus and Caps Lock is on, a line under it says so.
 *
 * A native input: `value`, `defaultValue`, `onChange`, `name` and `ref` work as
 * usual, and the value lives in the input alone. `autoComplete` is
 * `current-password`; give `new-password` where a password is chosen. Inside a
 * Field it takes its label, hint, error and `required`, as Input does.
 * `className` goes to the wrapper; every other prop goes to the input.
 *
 * @example
 * ```tsx
 * <Field label='Password' required>
 *   <PasswordInput name='password' />
 * </Field>
 *
 * <Field label='New password' hint='At least 12 characters'>
 *   <PasswordInput name='newPassword' autoComplete='new-password' minLength={12} />
 * </Field>
 * ```
 *
 * @returns password field
 */
export const PasswordInput = ({
	autoComplete = 'current-password',
	className,
	disabled,
	labels,
	onBlur,
	onKeyDown,
	onKeyUp,
	ref,
	size = 'md',
	...props
}: PasswordInputProps) => {
	const texts = { ...useTexts().passwordInput, ...defined(labels) };
	const input = useRef<HTMLInputElement>(null);
	const password = usePasswordInput(input);

	return (
		<div className={cx(styles.root, className)}>
			<div className={styles.field}>
				<input
					{...useFieldControl(props)}
					autoComplete={autoComplete}
					className={cx(control.control, control[size], styles.input)}
					disabled={disabled}
					onBlur={(event) => {
						password.forgetCapsLock();
						onBlur?.(event);
					}}
					onKeyDown={(event) => {
						password.readCapsLock(event);
						onKeyDown?.(event);
					}}
					onKeyUp={(event) => {
						password.readCapsLock(event);
						onKeyUp?.(event);
					}}
					ref={mergeRefs(input, ref)}
					type={password.isVisible ? 'text' : 'password'}
				/>
				<button
					aria-label={texts.show}
					aria-pressed={password.isVisible}
					className={styles.toggle}
					data-state={password.isVisible ? 'visible' : 'hidden'}
					disabled={disabled}
					onClick={password.toggle}
					// a press with the pointer leaves the focus in the field
					onMouseDown={(event) => event.preventDefault()}
					title={password.isVisible ? texts.hide : texts.show}
					type='button'
				>
					<Icon name='eye' size='sm' />
				</button>
			</div>
			<span
				aria-live='polite'
				className={cx(control.hint, styles.notice)}
			>
				{password.isCapsLockOn && texts.capsLock}
			</span>
		</div>
	);
};

export interface PasswordInputProps extends Omit<
	ComponentProps<'input'>,
	'size' | 'type'
> {
	labels?: Partial<UiTexts['passwordInput']>;
	size?: 'lg' | 'md' | 'sm';
}
