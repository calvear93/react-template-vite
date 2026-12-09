import { type ReactNode, useId, useRef } from 'react';
import { cx } from '../../internal/cx.ts';
import {
	type FieldGroupProps,
	useFieldGroup,
} from '../../internal/field/use-field-group.hook.ts';
import { useControllableState } from '../../internal/use-controllable-state.hook.ts';
import { useFormReset } from '../../internal/use-form-reset.hook.ts';
import control from '../../internal/control/control.module.css';
import styles from './RadioGroup.module.css';

/**
 * One of a few, all visible: native radios in a fieldset named by its `legend`.
 * `variant='cards'` draws each option as a card, for choices that need a
 * description (the roles of a user). Controlled with `value`, or uncontrolled
 * with `defaultValue`; `name` sends the chosen value with its form, and a reset
 * of that form puts the first choice back.
 *
 * It names, describes and marks itself (`legend`, `hint`, `error`, `required`);
 * inside a Field, what it was not given comes from the Field, whose label names
 * the group.
 *
 * @example
 * ```tsx
 * <RadioGroup
 *   legend='Type of care'
 *   name='kind'
 *   options={[
 *     { value: 'urgent', label: 'Urgent', description: 'Immediate care' },
 *     { value: 'scheduled', label: 'Scheduled' },
 *   ]}
 *   onValueChange={setKind}
 * />
 *
 * <Field label='Kind of care' error={errors.kind} required>
 *   <RadioGroup name='kind' options={kinds} />
 * </Field>
 * ```
 *
 * @returns group of radios
 */
export const RadioGroup = <Value extends string>({
	className,
	defaultValue,
	disabled = false,
	error,
	hint,
	legend,
	name,
	onValueChange,
	options,
	orientation = 'vertical',
	required,
	size = 'md',
	value,
	variant = 'plain',
}: RadioGroupProps<Value>) => {
	const id = useId();
	const first = useRef<HTMLInputElement>(null);
	const group = useFieldGroup({ error, hint, legend, required });
	const [selected, setSelected] = useControllableState<Value | undefined>({
		defaultValue,
		value,
		// no choice is not a value: nothing in the group takes one away
		onChange: (next) => {
			if (next !== undefined) onValueChange?.(next);
		},
	});

	// a reset of its form puts the first choice back
	useFormReset(first, () => setSelected(defaultValue));

	return (
		<fieldset
			className={cx(
				styles.root,
				styles[orientation],
				styles[variant],
				className,
			)}
			data-size={size}
			disabled={disabled}
			{...group.fieldset}
			role='radiogroup'
		>
			{group.hasLegend && (
				<legend className={styles.legend} id={group.legendId}>
					{legend}
					{group.required && (
						<span aria-hidden className={styles.mark}>
							*
						</span>
					)}
				</legend>
			)}

			<div className={styles.options}>
				{options.map((option, index) => {
					const optionId = `${id}-${index}`;
					const descriptionId = option.description
						? `${optionId}-description`
						: undefined;

					return (
						<label className={styles.option} key={option.value}>
							<input
								aria-describedby={descriptionId}
								aria-labelledby={`${optionId}-label`}
								checked={option.value === selected}
								className={styles.input}
								disabled={option.disabled}
								name={name ?? id}
								onChange={() => setSelected(option.value)}
								ref={index === 0 ? first : undefined}
								required={group.required}
								type='radio'
								value={option.value}
							/>
							<span className={styles.text}>
								<span
									className={styles.label}
									id={`${optionId}-label`}
								>
									{option.label}
								</span>
								{option.description && (
									<span
										className={styles.description}
										id={descriptionId}
									>
										{option.description}
									</span>
								)}
							</span>
						</label>
					);
				})}
			</div>

			{group.hasHint && (
				<span className={control.hint} id={group.hintId}>
					{hint}
				</span>
			)}
			<span
				aria-live='polite'
				className={control.error}
				id={group.errorId}
			>
				{error}
			</span>
		</fieldset>
	);
};

export interface RadioOption<Value extends string = string> {
	label: ReactNode;
	value: Value;
	description?: ReactNode;
	disabled?: boolean;
}

export interface RadioGroupProps<
	Value extends string = string,
> extends FieldGroupProps {
	options: readonly RadioOption<Value>[];
	className?: string;
	/** The option chosen at first, uncontrolled, and what a reset of its form puts back. */
	defaultValue?: Value;
	disabled?: boolean;
	/** The name the chosen value is sent with. */
	name?: string;
	orientation?: 'horizontal' | 'vertical';
	/** The size of the radios and of their text. */
	size?: 'lg' | 'md' | 'sm';
	/** The option chosen, controlled. */
	value?: Value;
	/** `cards`: each option a card, the chosen one in the brand's pair. */
	variant?: 'cards' | 'plain';
	onValueChange?: (value: Value) => void;
}
