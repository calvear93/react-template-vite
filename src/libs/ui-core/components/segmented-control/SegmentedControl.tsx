import { type ComponentProps, useId, useRef } from 'react';
import { type IconName } from '../../icon/icon.registry.ts';
import { Icon } from '../../icon/Icon.tsx';
import { cx } from '../../internal/cx.ts';
import {
	type FieldGroupProps,
	useFieldGroup,
} from '../../internal/field/use-field-group.hook.ts';
import { useControllableState } from '../../internal/use-controllable-state.hook.ts';
import { useFormReset } from '../../internal/use-form-reset.hook.ts';
import control from '../../internal/control/control.module.css';
import styles from './SegmentedControl.module.css';

/**
 * Two to four options as joined buttons, one always chosen: the view of a list
 * (table or cards), a period, a unit. They are native radios in a `fieldset`, so
 * the arrows move through them, a form sends the one chosen and a reset puts the
 * first choice back. Its `legend` names the group for assistive technology (it
 * is not shown: the options speak for themselves).
 *
 * As every group it takes `legend`, `hint`, `error` and `required`; inside a Field,
 * what it was not given comes from the Field, whose label names it (and is shown).
 *
 * For more options, or ones that need a sentence, use RadioGroup; to change what
 * a page shows below, Tabs.
 *
 * @example
 * ```tsx
 * <SegmentedControl
 *   legend='View'
 *   options={[
 *     { value: 'table', label: 'Table', icon: 'list' },
 *     { value: 'cards', label: 'Cards', icon: 'document' },
 *   ]}
 *   value={view}
 *   onValueChange={setView}
 * />
 * ```
 *
 * @returns segmented control
 */
export const SegmentedControl = <Value extends string = string>({
	'aria-invalid': ariaInvalid,
	id,
	'aria-describedby': describedBy,
	'aria-label': ariaLabel,
	'aria-labelledby': labelledBy,
	className,
	defaultValue,
	error,
	hint,
	legend,
	name,
	onValueChange,
	options,
	required,
	size = 'md',
	value,
	...props
}: SegmentedControlProps<Value>) => {
	const groupName = useId();
	const group = useFieldGroup({
		'aria-invalid': ariaInvalid,
		id,
		'aria-describedby': describedBy,
		'aria-label': ariaLabel,
		'aria-labelledby': labelledBy,
		error,
		hint,
		legend,
		required,
	});
	const first = useRef<HTMLInputElement>(null);
	const initial = defaultValue ?? options[0]?.value;
	const [selected, setSelected] = useControllableState({
		defaultValue: initial,
		value,
		onChange: (next) => {
			if (next !== undefined) onValueChange?.(next);
		},
	});

	useFormReset(first, () => setSelected(initial));

	return (
		<fieldset
			{...props}
			aria-label={ariaLabel}
			className={cx(styles.root, className)}
			data-size={size}
			{...group.fieldset}
			role='radiogroup'
		>
			{group.hasLegend && (
				<legend className={styles.legend} id={group.legendId}>
					{legend}
				</legend>
			)}

			<div className={styles.options}>
				{options.map((option, index) => (
					<label className={styles.option} key={option.value}>
						<input
							checked={option.value === selected}
							className={styles.input}
							disabled={option.disabled}
							name={name ?? groupName}
							onChange={() => setSelected(option.value)}
							ref={index === 0 ? first : undefined}
							type='radio'
							value={option.value}
						/>
						<span className={styles.segment}>
							{option.icon && (
								<Icon name={option.icon} size='sm' />
							)}
							{option.label}
						</span>
					</label>
				))}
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

/** An option of a SegmentedControl. */
export interface SegmentedControlOption<Value extends string = string> {
	label: string;
	value: Value;
	disabled?: boolean;
	icon?: IconName;
}

export interface SegmentedControlProps<Value extends string = string>
	extends
		FieldGroupProps,
		Omit<ComponentProps<'fieldset'>, 'children' | 'defaultValue' | 'role'> {
	/** Two to four options. */
	options: readonly SegmentedControlOption<Value>[];
	/** The option it starts with (the first one otherwise), and goes back to on a reset. */
	defaultValue?: Value;
	/** The name the chosen value is sent with. */
	name?: string;
	size?: 'lg' | 'md' | 'sm';
	/** The option chosen. Makes it controlled. */
	value?: Value;
	onValueChange?: (value: Value) => void;
}
