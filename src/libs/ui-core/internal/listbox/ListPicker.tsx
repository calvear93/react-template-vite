import { type RefObject, useRef } from 'react';
import { Badge } from '../../components/badge/Badge.tsx';
import { Button } from '../../components/button/Button.tsx';
import { Tooltip } from '../../components/tooltip/Tooltip.tsx';
import { VisuallyHidden } from '../../components/visually-hidden/VisuallyHidden.tsx';
import { useLocale } from '../../format/locale.hook.ts';
import { formatNumber } from '../../format/number.ts';
import { Icon } from '../../icon/Icon.tsx';
import { cx } from '../cx.ts';
import {
	type FieldControlProps,
	useFieldControl,
} from '../field/use-field-control.hook.ts';
import { HiddenInput } from '../hidden-input/HiddenInput.tsx';
import { hintFrame } from '../hint/hint-frame.ts';
import { isCut } from '../hint/is-cut.ts';
import { useLiveHint } from '../hint/use-live-hint.hook.ts';
import { Popup } from '../popup/Popup.tsx';
import { useFormReset } from '../use-form-reset.hook.ts';
import { useListPicker } from './list-picker.hook.ts';
import {
	type ListItem,
	type ListOption,
	type ListPlaceholder,
} from './listbox.model.ts';
import { Listbox } from './Listbox.tsx';
import control from '../control/control.module.css';
import styles from './ListPicker.module.css';

type Picker = ReturnType<typeof useListPicker>;

/** The badges a compact field shows at most; the rest are a «+N». */
const COMPACT_BADGES = 3;

/** The search box above the list: what is typed filters it, the keys move through it. */
const SearchBox = ({
	label,
	picker,
	ref,
}: {
	label: string;
	picker: Picker;
	ref: RefObject<HTMLInputElement | null>;
}) => (
	<div className={styles.search}>
		<Icon name='search' size='sm' />
		<input
			aria-activedescendant={picker.activeId}
			aria-autocomplete='list'
			aria-controls={picker.listId}
			aria-expanded
			aria-label={label}
			autoComplete='off'
			className={styles.searchInput}
			onChange={(event) => picker.search(event.target.value)}
			placeholder={label}
			ref={ref}
			role='combobox'
			type='text'
			value={picker.query}
		/>
	</div>
);

/** The foot of a list where several can be picked: how many are, and the way to clear them. */
const Foot = ({
	clearable,
	picker,
	texts,
}: {
	clearable: boolean;
	picker: Picker;
	texts: ListPickerTexts;
}) => {
	const { locale } = useLocale();
	const count = picker.selected.length;

	return (
		<div className={styles.footer}>
			<span aria-live='polite'>
				{texts.selected?.(count, formatNumber(count, locale))}
			</span>
			{clearable && (
				<Button
					disabled={picker.selected.length === 0}
					onClick={picker.clear}
					size='sm'
					variant='ghost'
				>
					{texts.clear}
				</Button>
			)}
		</div>
	);
};

/** The list, what it says when the search leaves it empty, and its foot where several can be picked. */
const Options = ({
	clearable,
	multiple,
	picker,
	texts,
	values,
}: {
	clearable: boolean;
	multiple: boolean;
	picker: Picker;
	texts: ListPickerTexts;
	values: readonly string[];
}) => (
	<>
		<Listbox
			active={picker.active}
			aria-label={texts.list}
			className={styles.list}
			id={picker.listId}
			items={picker.items}
			multiple={multiple}
			pointed={picker.isPointed}
			query={picker.query}
			values={values}
		/>
		{picker.items.length === 0 && (
			<p className={styles.empty} role='status'>
				{texts.empty}
			</p>
		)}
		{multiple && (
			<Foot clearable={clearable} picker={picker} texts={texts} />
		)}
	</>
);

/** What a field that is not compact says: what is picked in one line, and how many where several can be. */
const Summary = ({
	count,
	placeholder,
	summary,
}: {
	count: number;
	placeholder: string;
	summary: string;
}) => (
	<>
		<span
			className={styles.value}
			data-placeholder={summary === '' || undefined}
		>
			{summary || placeholder}
		</span>
		{count > 0 && (
			<span aria-hidden className={styles.count}>
				{count}
			</span>
		)}
	</>
);

/** The badge of an option or a placeholder, or its label where it has none: hidden from readers. */
const Code = ({ item }: { item: ListPlaceholder }) =>
	item.badge ? (
		<Badge aria-hidden size='sm' tone={item.badge.tone}>
			{item.badge.text}
		</Badge>
	) : (
		<span aria-hidden>{item.label}</span>
	);

/**
 * What a compact field says: the badges of what is picked (at most COMPACT_BADGES
 * and a «+N»), or the placeholder's; readers hear the labels instead.
 */
const CompactValue = ({
	placeholder,
	selected,
	summary,
}: {
	placeholder: ListPlaceholder;
	selected: readonly ListOption[];
	summary: string;
}) => {
	const more = selected.length - COMPACT_BADGES;

	return (
		<span
			className={cx(styles.value, styles.badges)}
			data-placeholder={summary === '' || undefined}
		>
			{selected.slice(0, COMPACT_BADGES).map((option) => (
				<Code item={option} key={option.value} />
			))}
			{more > 0 && (
				<Badge aria-hidden size='sm'>
					+{more}
				</Badge>
			)}
			{selected.length === 0 && <Code item={placeholder} />}
			<VisuallyHidden>{summary || placeholder.label}</VisuallyHidden>
		</span>
	);
};

/** What the field says: the badges of what is picked when compact, else the labels. */
const Value = ({
	compact,
	multiple,
	placeholder,
	selected,
	summary,
}: {
	compact: boolean;
	multiple: boolean;
	placeholder: ListPlaceholder;
	selected: readonly ListOption[];
	summary: string;
}) =>
	compact ? (
		<CompactValue
			placeholder={placeholder}
			selected={selected}
			summary={summary}
		/>
	) : (
		<Summary
			count={multiple ? selected.length : 0}
			placeholder={placeholder.label}
			summary={summary}
		/>
	);

/** The placeholder as a label with its badge, when it is given as a text. */
const placeholderOf = (placeholder: ListPlaceholder | string) =>
	typeof placeholder === 'string' ? { label: placeholder } : placeholder;

/**
 * The hint of the field: what is picked, when the field cuts it. A compact one shows only
 * badges: always, and the placeholder too.
 */
const hintFor = ({
	compact,
	field,
	placeholder,
	summary,
}: {
	compact: boolean;
	field: HTMLElement | null;
	placeholder: ListPlaceholder;
	summary: string;
}) => {
	if (compact) return summary || placeholder.label;

	// what the field says comes first in it, before the count
	return isCut(field?.firstElementChild ?? null) ? summary : '';
};

/** Whether the field shows its cross: several are cleared from the foot of the list instead. */
const hasFieldClear = ({
	clearable,
	count,
	disabled,
	multiple,
}: {
	clearable: boolean;
	count: number;
	disabled: boolean;
	multiple: boolean;
}) => clearable && !multiple && count > 0 && !disabled;

/**
 * The picker under SearchSelect and MultiSelect: a button with the look of a
 * field that says what is picked (a select-only `combobox`: a label names it and
 * its text is its value), and its list in a popup of the width of the field,
 * with a search box above it (`searchable`) and, where several can be picked
 * (`multiple`), a foot that counts them. `clearable` takes the selection away:
 * a cross in the field of a single picker, «Clear» in the foot of a multiple one.
 * `compact` shows in the field the badges of what is picked instead of their
 * labels (at most three and a «+N», no count), or the placeholder's; the labels
 * stay its tooltip and what a reader hears, and its list is as wide as they are.
 *
 * Inside a Field it takes its label, hint, error and `required`. With a `name`
 * its form gets the value (one per option picked) and a reset of that form calls
 * `onReset`.
 *
 * @returns picker
 */
export const ListPicker = ({
	className,
	clearable = false,
	compact = false,
	disabled = false,
	multiple,
	name,
	onReset,
	onValuesChange,
	options,
	placeholder: given,
	searchable,
	size = 'md',
	texts,
	values,
	...props
}: ListPickerProps) => {
	const placeholder = placeholderOf(given);
	const root = useRef<HTMLDivElement>(null);
	const trigger = useRef<HTMLButtonElement>(null);
	const search = useRef<HTMLInputElement>(null);
	const { required, ...field } = useFieldControl(props);
	const picker = useListPicker({
		multiple,
		onValuesChange,
		options,
		root,
		search,
		searchable,
		trigger,
		values,
	});
	const count = picker.selected.length;
	const summary = picker.selected.map(({ label }) => label).join(', ');
	const hint = useLiveHint(() =>
		hintFor({ compact, field: trigger.current, placeholder, summary }),
	);
	const canClear = hasFieldClear({ clearable, count, disabled, multiple });

	useFormReset(trigger, onReset);

	return (
		<Tooltip
			className={cx(hintFrame(compact), className)}
			content={hint.text}
			describes={false}
			// its list is open: the hint would cover it
			disabled={!hint.isOn || picker.isOpen}
		>
			<div
				{...hint.handlers}
				className={cx(styles.root, compact && styles.compact)}
				onBlur={picker.handleBlur}
				ref={root}
			>
				<button
					{...field}
					aria-activedescendant={
						searchable ? undefined : picker.activeId
					}
					aria-controls={picker.listId}
					aria-expanded={picker.isOpen}
					aria-haspopup='listbox'
					aria-required={required}
					className={cx(
						control.control,
						control[size],
						styles.trigger,
					)}
					data-clearable={canClear || undefined}
					disabled={disabled}
					onClick={picker.toggle}
					onKeyDown={picker.handleKeyDown}
					onKeyUp={picker.handleKeyUp}
					ref={trigger}
					role='combobox'
					type='button'
				>
					<Value
						compact={compact}
						multiple={multiple}
						placeholder={placeholder}
						selected={picker.selected}
						summary={summary}
					/>
				</button>

				{canClear && (
					<button
						aria-label={texts.clear}
						className={styles.clear}
						onClick={picker.clear}
						type='button'
					>
						<Icon name='close' size='xs' />
					</button>
				)}
				<Icon
					className={styles.indicator}
					name='chevron-down'
					size='sm'
				/>

				{name !== undefined && (
					<HiddenInput
						disabled={disabled}
						name={name}
						value={multiple ? values : (values[0] ?? '')}
					/>
				)}

				<Popup
					anchor={root}
					className={cx(styles.popup, compact && styles.wide)}
					// a compact field is narrower than its labels: its list is as wide as they are
					matchWidth={!compact}
					maxHeight={360}
					onClick={picker.handleClick}
					onKeyDown={picker.handleKeyDown}
					onMouseDown={(event) => {
						// a press on the popup keeps the focus where it is; its search box takes it
						if (event.target !== search.current)
							event.preventDefault();
					}}
					onPointerMove={picker.handlePointerMove}
					open={picker.isOpen}
				>
					{searchable && (
						<SearchBox
							label={texts.search}
							picker={picker}
							ref={search}
						/>
					)}
					<Options
						clearable={clearable}
						multiple={multiple}
						picker={picker}
						texts={texts}
						values={values}
					/>
				</Popup>
			</div>
		</Tooltip>
	);
};

/** The texts of a picker. */
export interface ListPickerTexts {
	/** The button that takes the selection away. */
	clear: string;
	/** Shown when the search leaves no option. */
	empty: string;
	/** The name of the list, for assistive technology. */
	list: string;
	/** The name and the placeholder of the search box. */
	search: string;
	/** How many are picked, in the foot of a multiple picker: the count, and as the locale writes it. */
	selected?: (count: number, formatted: string) => string;
}

export interface ListPickerProps extends FieldControlProps {
	/** Several options can be picked: the list stays open and its foot counts them. */
	multiple: boolean;
	/** The options, grouped or not. */
	options: readonly ListItem[];
	/** Shown in the field while nothing is picked: a text, or a label with its badge. */
	placeholder: ListPlaceholder | string;
	/** A search box above the list. */
	searchable: boolean;
	texts: ListPickerTexts;
	/** The values picked. */
	values: readonly string[];
	'aria-label'?: string;
	'aria-labelledby'?: string;
	className?: string;
	/** The selection can be taken away: a cross in the field, or «Clear» in the foot of a multiple picker. */
	clearable?: boolean;
	/** The field shows the badges of what is picked, the labels in its tooltip. */
	compact?: boolean;
	disabled?: boolean;
	/** The name the values are sent with. */
	name?: string;
	size?: 'lg' | 'md' | 'sm';
	/** The form the picker is in was reset. */
	onReset: () => void;
	onValuesChange: (values: string[]) => void;
}
