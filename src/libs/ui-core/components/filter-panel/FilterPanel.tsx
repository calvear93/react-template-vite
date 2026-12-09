import { type ReactNode, useId } from 'react';
import { type UiTexts } from '../../i18n/en.ts';
import { useTexts } from '../../i18n/texts.hook.ts';
import { defined } from '../../internal/defined.ts';
import { Button } from '../button/Button.tsx';
import { Card } from '../card/Card.tsx';
import { FilterBar, type FilterBarProps } from '../filter-bar/FilterBar.tsx';
import styles from './FilterPanel.module.css';

/**
 * The filters of a list in their own card: a FilterBar whose end holds a note
 * (`footer`) and the actions on all the filters, at the right of the rest of the
 * last row of fields (or of a row of their own when they do not fit there), so
 * they do not read as part of the last field.
 *
 * With `onClear` the footer has «Clear filters»: the page takes every filter of
 * the form it gets back to where it starts (which only it knows; `form.reset()`
 * when that is how they were drawn, applied by itself with `autoSubmit`, else set
 * them and `form.requestSubmit()`), and the button is disabled while
 * no filter is active (`activeCount`). `clearDisplay` draws it as an icon (the
 * default, its text as its name and tooltip), an icon and its text, or its text.
 * «Apply filters» submits the filters; it shows unless they apply by themselves
 * (`showApply`). Narrow, the FilterBar folds its fields into a drawer as always;
 * the note and the actions stay next to its button.
 *
 * @example
 * ```tsx
 * <FilterPanel autoSubmit activeCount={count} onClear={(form) => form.reset()}
 *   onSubmit={(data) => setFilters(Object.fromEntries(data))}
 *   footer='Default filter applied'>
 *   <Field label='Search'><Input name='q' type='search' /></Field>
 * </FilterPanel>
 * ```
 *
 * @returns card with the filter form
 */
export const FilterPanel = ({
	id,
	activeCount = 0,
	autoSubmit = false,
	className,
	clearDisplay = 'icon',
	footer,
	labels,
	onClear,
	showApply = !autoSubmit,
	...props
}: FilterPanelProps) => {
	const texts = { ...useTexts().filterPanel, ...defined(labels) };
	const ownId = useId();
	const formId = id ?? ownId;
	const hasFooter = Boolean(footer || onClear || showApply);

	const clear = onClear && (
		<Button
			disabled={activeCount === 0}
			form={formId}
			icon={clearDisplay === 'text' ? undefined : 'eraser'}
			iconOnly={clearDisplay === 'icon'}
			onClick={(event) => {
				const node = event.currentTarget.form;

				if (node) onClear(node);
			}}
			size='sm'
			variant='ghost'
		>
			{texts.clearAll}
		</Button>
	);

	return (
		<Card className={className}>
			<FilterBar
				activeCount={activeCount}
				autoSubmit={autoSubmit}
				end={
					hasFooter ? (
						<>
							{footer && (
								<span className={styles.note}>{footer}</span>
							)}
							<span className={styles.actions}>
								{clear}
								{showApply && (
									<Button
										form={formId}
										size='sm'
										type='submit'
									>
										{texts.applyAll}
									</Button>
								)}
							</span>
						</>
					) : undefined
				}
				id={formId}
				labels={labels}
				{...props}
			/>
		</Card>
	);
};

export interface FilterPanelProps extends Omit<FilterBarProps, 'labels'> {
	/** How «Clear filters» is drawn: its icon (its text is its name), icon and text, or text. */
	clearDisplay?: 'icon-text' | 'icon' | 'text';
	/** A note before the actions (a default that applies, a count). */
	footer?: ReactNode;
	/** The texts of the bar and of the footer. */
	labels?: Partial<UiTexts['filterBar'] & UiTexts['filterPanel']>;
	/** «Apply filters» in the footer; by default when the filters do not apply by themselves. */
	showApply?: boolean;
	/** Takes every filter of the form back to where it starts: with it, the footer has «Clear filters». */
	onClear?: (form: HTMLFormElement) => void;
}
