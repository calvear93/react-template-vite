import { type ComponentProps, type ReactNode, useId } from 'react';
import { cx } from '../../internal/cx.ts';
import { useFieldControl } from '../../internal/field/use-field-control.hook.ts';
import styles from './Checkbox.module.css';

/**
 * A yes/no, or one of several of a few. The whole row toggles it. A native
 * checkbox (controlled or not); its text is its name and the `description`
 * describes it. Inside a Field it takes its hint, its error and `required` from
 * it, and without a text of its own, its name too. `className` goes to the row;
 * the other props and the `ref`, to the `<input>`.
 *
 * @example
 * ```tsx
 * <Checkbox name='terms' required description='You can withdraw it at any time'>
 *   I authorize the use of my data for this request
 * </Checkbox>
 * ```
 *
 * @returns checkbox
 */
export const Checkbox = ({
	children,
	className,
	description,
	size = 'md',
	...props
}: CheckboxProps) => {
	const id = useId();
	const descriptionId = description ? `${id}-description` : undefined;
	// its description joins the one the caller gives, and the texts of its Field
	const field = useFieldControl({
		...props,
		'aria-describedby': cx(props['aria-describedby'], descriptionId),
	});
	const hasText = children !== undefined || description !== undefined;

	return (
		<label className={cx(styles.root, styles[size], className)}>
			<input
				aria-labelledby={
					children === undefined ? undefined : `${id}-label`
				}
				type='checkbox'
				{...field}
				className={styles.input}
			/>
			{hasText && (
				<span className={styles.text}>
					<span className={styles.label} id={`${id}-label`}>
						{children}
					</span>
					{description && (
						<span className={styles.description} id={descriptionId}>
							{description}
						</span>
					)}
				</span>
			)}
		</label>
	);
};

export interface CheckboxProps extends Omit<
	ComponentProps<'input'>,
	'size' | 'type'
> {
	/** The name of the checkbox; without one it takes the label of its Field. */
	children?: ReactNode;
	/** A second line that explains the choice. */
	description?: ReactNode;
	size?: 'lg' | 'md' | 'sm';
}
