import { type ComponentProps } from 'react';
import { Icon } from '../../icon/Icon.tsx';
import { cx } from '../../internal/cx.ts';
import { useFieldControl } from '../../internal/field/use-field-control.hook.ts';
import { hintFrame } from '../../internal/hint/hint-frame.ts';
import { isCut } from '../../internal/hint/is-cut.ts';
import { useLiveHint } from '../../internal/hint/use-live-hint.hook.ts';
import { Badge, type OptionBadge } from '../badge/Badge.tsx';
import { Tooltip } from '../tooltip/Tooltip.tsx';
import control from '../../internal/control/control.module.css';
import picker from '../../internal/select-picker/select-picker.module.css';
import styles from './Select.module.css';

/**
 * An option of the select. A `badge` heads it, hidden from readers so the option
 * is named by its label; a browser that draws its own select shows the text,
 * «ADM · Administrator»: the separator only shows there. `data-label` keeps the
 * label for the tooltip (never the `label` attribute: the select of the kit would
 * show it instead of the badge).
 */
const drawOption = ({ badge, disabled, label, value }: SelectOption) => (
	<option
		data-label={badge ? label : undefined}
		disabled={disabled}
		key={value}
		value={value}
	>
		{badge ? (
			<>
				<Badge
					aria-hidden
					className={styles.badge}
					size='sm'
					tone={badge.tone}
				>
					{badge.text}
				</Badge>
				<span aria-hidden className={styles.separator}>
					{' · '}
				</span>
				<span className={styles.label}>{label}</span>
			</>
		) : (
			label
		)}
	</option>
);

/** The empty choice: a text, or a label with its badge. */
const drawPlaceholder = (placeholder: SelectPlaceholder | string) =>
	typeof placeholder === 'string' ? (
		<option value=''>{placeholder}</option>
	) : (
		drawOption({ ...placeholder, value: '' })
	);

/**
 * Puts in the button of a select the element the browser fills with the option
 * chosen (customizable select). By hand: its content is the browser's, and React
 * knows no such tag.
 */
const holdChosen = (button: HTMLButtonElement | null) => {
	if (button && !button.firstChild)
		button.append(document.createElement('selectedcontent'));
};

/**
 * The hint of a select cut to one line: the label of the option chosen, without its badge.
 * Compact, always; else only when the closed select cuts it.
 */
const chosenOf = (root: HTMLElement, compact: boolean) => {
	const select = root.querySelector('select');
	const option = select?.options[select.selectedIndex];

	if (!option || !(compact || isCut(root.querySelector('selectedcontent'))))
		return '';

	return option.dataset.label ?? option.text;
};

/**
 * One of many known options: the native select (its keyboard, its mobile picker),
 * with its open list drawn by the kit where the browser allows it. Give the
 * options as data (`options`) or as `<option>` children; an item of `options`
 * with its own `options` is a group (`<optgroup>`): a heading over them, which
 * selects nothing. `className` goes to the wrapper; every other prop and the
 * `ref` go to the `<select>`.
 *
 * `truncate` keeps the closed select on one line, cut with an ellipsis and whole
 * in its tooltip and in the open list: for a select that shares a row with
 * other controls, which a long option would otherwise make taller than them.
 *
 * An option (or the `placeholder`) may carry a `badge`: a short code in a Badge
 * ahead of its label, hidden from readers. `compact` (one line too) shows closed
 * only the badge of the option chosen (the label of one without it), the label
 * in its tooltip: for a narrow column; the open list shows badge and label.
 *
 * For a long list use SearchSelect; for several options at once, MultiSelect.
 *
 * @example
 * ```tsx
 * <Field label='Region'>
 *   <Select name='region' placeholder='Select…' options={regions} />
 * </Field>
 *
 * <Select
 *   aria-label='City'
 *   options={[
 *     { label: 'Oregon', options: [{ value: 'portland', label: 'Portland' }] },
 *     { label: 'Washington', options: [{ value: 'seattle', label: 'Seattle' }] },
 *   ]}
 * />
 *
 * // in a row with other controls: one line, whatever the length of the option
 * <Select aria-label='Priority' options={priorities} truncate />
 *
 * // a narrow column: closed, only the code of the role
 * <Select
 *   aria-label='Role'
 *   compact
 *   options={[{ value: 'ADM', label: 'Administrator', badge: { text: 'ADM', tone: 'info' } }]}
 * />
 * ```
 *
 * @returns select
 */
export const Select = ({
	children,
	className,
	compact = false,
	options,
	placeholder,
	size = 'md',
	truncate: oneLine = false,
	...props
}: SelectProps) => {
	const truncate = oneLine || compact;
	// a title of its own is its only hint
	const isHinted = truncate && props.title === undefined;
	const hint = useLiveHint((root: HTMLElement) =>
		isHinted ? chosenOf(root, compact) : '',
	);

	const select = (
		<span
			{...hint.handlers}
			className={cx(
				styles.root,
				truncate && styles.truncate,
				compact && styles.compact,
				!isHinted && className,
			)}
		>
			<select
				{...useFieldControl(props)}
				className={cx(
					control.control,
					control[size],
					picker.picker,
					styles.select,
				)}
			>
				{/* the option chosen as an element of its own, which is what can end in an
			    ellipsis; a browser that draws its own select ignores it */}
				{truncate && <button ref={holdChosen} type='button' />}
				{placeholder !== undefined && drawPlaceholder(placeholder)}
				{options?.map((item) =>
					'options' in item ? (
						<optgroup
							disabled={item.disabled}
							key={`group-${item.label}`}
							label={item.label}
						>
							{item.options.map(drawOption)}
						</optgroup>
					) : (
						drawOption(item)
					),
				)}
				{children}
			</select>
			<Icon className={styles.indicator} name='chevron-down' size='sm' />
		</span>
	);

	if (!isHinted) return select;

	return (
		<Tooltip
			className={cx(hintFrame(compact), className)}
			content={hint.text}
			describes={false}
			disabled={!hint.isOn}
		>
			{select}
		</Tooltip>
	);
};

export interface SelectOption {
	label: string;
	value: number | string;
	/** A short code in a Badge ahead of the label. */
	badge?: OptionBadge;
	disabled?: boolean;
}

/** An empty choice with a badge: what a compact select shows while nothing is chosen. */
export interface SelectPlaceholder {
	label: string;
	badge?: OptionBadge;
}

/** Options of a Select under a heading: the group selects nothing by itself. */
export interface SelectOptionGroup {
	label: string;
	options: readonly SelectOption[];
	/** None of its options can be chosen. */
	disabled?: boolean;
}

export interface SelectProps extends Omit<ComponentProps<'select'>, 'size'> {
	/** Closed, only the badge of the option chosen (one line); the label in its tooltip. */
	compact?: boolean;
	/** The options, or groups of them. */
	options?: readonly (SelectOption | SelectOptionGroup)[];
	/** The text of the empty choice («Select…», «All»), or a label with its badge. */
	placeholder?: SelectPlaceholder | string;
	size?: 'lg' | 'md' | 'sm';
	/** Keeps the closed select on one line, cut with an ellipsis. */
	truncate?: boolean;
}
