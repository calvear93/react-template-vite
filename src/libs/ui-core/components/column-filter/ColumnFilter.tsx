import { type ComponentProps, useId, useRef } from 'react';
import { useLocale } from '../../format/locale.hook.ts';
import { type UiTexts } from '../../i18n/en.ts';
import { useTexts } from '../../i18n/texts.hook.ts';
import { counted } from '../../internal/counted.ts';
import { cx } from '../../internal/cx.ts';
import { defined } from '../../internal/defined.ts';
import { Button } from '../button/Button.tsx';
import { Checkbox } from '../checkbox/Checkbox.tsx';
import { Indicator } from '../indicator/Indicator.tsx';
import { Input } from '../input/Input.tsx';
import { Popover } from '../popover/Popover.tsx';
import { useColumnFilter } from './column-filter.hook.ts';
import { type ColumnFilterOption } from './column-filter.model.ts';
import styles from './ColumnFilter.module.css';

export {
	type ColumnFilterOption,
	columnValues,
	matchesColumnFilter,
} from './column-filter.model.ts';

/**
 * The filter of a column, as a spreadsheet has it: a small button by its title
 * that opens a panel with a search, the values of the column to check and
 * «Select all», «Clear» and «Apply». The filter changes only when it
 * is applied (or with Enter in the search); closing the panel forgets what was
 * not. The button says the filter is on with a count of the values chosen.
 *
 * The value is the list of values chosen; an empty one is no filter (every value
 * checked is applied as none). Filtering the rows is the parent's: on the page,
 * or the API (`matchesColumnFilter` for the former, `columnValues` for the
 * options of a column the page already has). In a DataTable give it to the
 * column as its `filter`.
 *
 * @example
 * ```tsx
 * <ColumnFilter
 *   label='Status'
 *   options={columnValues(reports, (report) => report.state)}
 *   value={states}
 *   onValueChange={setStates}
 * />
 * ```
 *
 * @returns column filter
 */
export const ColumnFilter = ({
	align = 'start',
	className,
	label,
	labels,
	onValueChange,
	options,
	value,
	...props
}: ColumnFilterProps) => {
	const { locale } = useLocale();
	const texts = { ...useTexts().columnFilter, ...defined(labels) };
	const root = useRef<HTMLSpanElement>(null);
	const listId = useId();
	const name = `${texts.filter} ${label}`;
	const isActive = value.length > 0;
	const filter = useColumnFilter({ onValueChange, options, value });

	/** Ends with the focus on the button: the panel it was in is gone. */
	const finish = (action: () => void) => {
		action();
		root.current?.querySelector<HTMLElement>('[aria-haspopup]')?.focus();
	};

	return (
		<span
			className={cx(styles.root, className)}
			data-active={isActive ? '' : undefined}
			ref={root}
			{...props}
		>
			<Popover
				align={align}
				label={name}
				onOpenChange={filter.setOpen}
				open={filter.isOpen}
				renderTrigger={(triggerProps) => (
					<Indicator
						count={value.length}
						label={counted(texts.selected, value.length, locale)}
					>
						<Button
							{...triggerProps}
							className={styles.trigger}
							icon='filter'
							iconOnly
							size='sm'
							variant='ghost'
						>
							{name}
						</Button>
					</Indicator>
				)}
			>
				<form
					className={styles.panel}
					onSubmit={(event) => {
						event.preventDefault();

						if (filter.canApply) finish(filter.apply);
					}}
				>
					<Input
						aria-controls={listId}
						aria-label={texts.search}
						onChange={(event) =>
							filter.setQuery(event.target.value)
						}
						placeholder={`${texts.search}…`}
						size='sm'
						type='search'
						value={filter.query}
					/>

					{filter.matches.length > 0 ? (
						<>
							<Checkbox
								checked={filter.allState === true}
								className={styles.all}
								onChange={filter.toggleAll}
								ref={(node) => {
									if (node)
										node.indeterminate =
											filter.allState === 'mixed';
								}}
								size='sm'
							>
								{texts.selectAll}
							</Checkbox>
							<div
								aria-label={label}
								className={styles.list}
								id={listId}
								role='group'
							>
								{filter.matches.map((option) => (
									<Checkbox
										checked={filter.draft.has(option.value)}
										key={option.value}
										onChange={() =>
											filter.toggle(option.value)
										}
										size='sm'
									>
										{option.label === ''
											? texts.empty
											: option.label}
									</Checkbox>
								))}
							</div>
						</>
					) : (
						<p className={styles.none} id={listId}>
							{texts.noMatches}
						</p>
					)}

					<div className={styles.actions}>
						<Button
							onClick={() => finish(filter.clear)}
							size='sm'
							variant='ghost'
						>
							{texts.clear}
						</Button>
						<Button
							disabled={!filter.canApply}
							size='sm'
							type='submit'
						>
							{texts.apply}
						</Button>
					</div>
				</form>
			</Popover>
		</span>
	);
};

export interface ColumnFilterProps extends Omit<
	ComponentProps<'span'>,
	'children' | 'onChange'
> {
	/** The name of the column: «Filter <label>» names the button and its panel. */
	label: string;
	/** The values of the column (`columnValues`); `''` is the rows without one. */
	options: readonly (ColumnFilterOption | string)[];
	/** The values chosen; empty, no filter. */
	value: readonly string[];
	/** The edge of the button the panel lines up with. */
	align?: 'end' | 'start';
	/** The texts of the panel. */
	labels?: Partial<UiTexts['columnFilter']>;
	/** The filter applied: the values chosen, or none. */
	onValueChange: (values: string[]) => void;
}
