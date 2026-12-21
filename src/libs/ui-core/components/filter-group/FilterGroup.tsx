import { type ComponentProps, type ReactNode, useId } from 'react';
import { cx } from '../../internal/cx.ts';
import styles from './FilterGroup.module.css';

/**
 * Filters of a FilterBar (or a FilterPanel) that go together, under a small title.
 * The bar lays its groups out in columns that line up, side by side where they fit;
 * its `groupVariant` draws every group plain or in a box with the title on its line.
 * Grouping is optional: a field out of any group is one more cell of the bar.
 *
 * Without a `title` it is a ghost: it draws nothing, and its fields keep the place
 * and the width they would have in a group with one, so loose filters line up with
 * their neighbours. Give it an `aria-label` if they do go together.
 *
 * @example
 * ```tsx
 * <FilterPanel groupVariant='box' onSubmit={apply}>
 *   <FilterGroup title='Day and place'>
 *     <Field label='Date'><DatePicker name='date' /></Field>
 *     <Field label='Unit'><Select name='unit' options={units} /></Field>
 *   </FilterGroup>
 *   <FilterGroup>
 *     <Field label='Search'><Input name='q' type='search' /></Field>
 *   </FilterGroup>
 * </FilterPanel>
 * ```
 *
 * @returns group of filters
 */
export const FilterGroup = ({
	children,
	className,
	title,
	...props
}: FilterGroupProps) => {
	const titleId = useId();
	const isNamed = Boolean(title ?? props['aria-label']);

	return (
		<div
			aria-labelledby={title ? titleId : undefined}
			className={cx(styles.root, className)}
			data-filter-group={title ? 'titled' : 'ghost'}
			role={isNamed ? 'group' : undefined}
			{...props}
		>
			{title && (
				<span className={styles.title} id={titleId}>
					{title}
				</span>
			)}
			{children}
		</div>
	);
};

export interface FilterGroupProps extends Omit<
	ComponentProps<'div'>,
	'role' | 'title'
> {
	/** The fields. */
	children: ReactNode;
	/** Names the group; without it the group is a ghost that only lines its fields up. */
	title?: ReactNode;
}
