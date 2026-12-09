import { type ComponentProps } from 'react';
import { type UiTexts } from '../../i18n/en.ts';
import { useTexts } from '../../i18n/texts.hook.ts';
import { Icon } from '../../icon/Icon.tsx';
import { cx } from '../../internal/cx.ts';
import { defined } from '../../internal/defined.ts';
import { useFieldControl } from '../../internal/field/use-field-control.hook.ts';
import { mergeRefs } from '../../internal/merge-refs.ts';
import { useClearableInput } from './input.hook.ts';
import control from '../../internal/control/control.module.css';
import picker from '../../internal/listbox/ListPicker.module.css';
import styles from './Input.module.css';

type NativeInputProps = Omit<InputProps, 'clearable' | 'labels'>;

const NativeInput = ({
	className,
	size = 'md',
	...props
}: NativeInputProps) => (
	<input
		type='text'
		{...useFieldControl(props)}
		className={cx(control.control, control[size], className)}
	/>
);

/** The input with its «Clear» button (see Input). */
const ClearableInput = ({
	className,
	labels,
	onChange,
	ref,
	size = 'md',
	...props
}: Omit<InputProps, 'clearable'>) => {
	const texts = { ...useTexts().input, ...defined(labels) };
	const field = useFieldControl(props);
	const { clear, handleChange, hasText, input } = useClearableInput({
		defaultValue: field.defaultValue,
		onChange,
		value: field.value,
	});
	const canClear = hasText && !field.disabled && !field.readOnly;

	return (
		<span className={styles.root}>
			<input
				type='text'
				{...field}
				className={cx(
					control.control,
					control[size],
					styles.input,
					className,
				)}
				data-clearable={canClear || undefined}
				onChange={handleChange}
				ref={mergeRefs(input, ref)}
			/>
			{canClear && (
				<button
					aria-label={texts.clear}
					className={cx(picker.clear, styles.clear)}
					onClick={clear}
					type='button'
				>
					<Icon name='close' size='xs' />
				</button>
			)}
		</span>
	);
};

/**
 * Free text in one line. A native input: `value`, `defaultValue`, `onChange`,
 * `name` and `ref` work as usual, so it also runs uncontrolled inside a form.
 * Inside a Field it takes its label, description and invalid state from it.
 *
 * `clearable` adds a «Clear» button inside the field while it has text (never
 * while it is disabled or read-only): it empties the input as a key would, so
 * `onChange` and its form hear it, controlled or not, and gives the focus back to
 * the input. The input then sits in a wrapper; `className` and `ref` still go to
 * the input.
 *
 * @example
 * ```tsx
 * <Field label='Name'>
 *   <Input name='name' autoComplete='given-name' />
 * </Field>
 *
 * <Input aria-label='Search' type='search' name='q' clearable />
 * ```
 *
 * @returns input
 */
export const Input = ({ clearable = false, labels, ...props }: InputProps) =>
	clearable ? (
		<ClearableInput labels={labels} {...props} />
	) : (
		<NativeInput {...props} />
	);

export interface InputProps extends Omit<ComponentProps<'input'>, 'size'> {
	/** A button inside the field empties it, while it has text. */
	clearable?: boolean;
	labels?: Partial<UiTexts['input']>;
	size?: 'lg' | 'md' | 'sm';
}
