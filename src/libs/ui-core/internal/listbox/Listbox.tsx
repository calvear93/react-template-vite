import {
	type ComponentProps,
	memo,
	type ReactNode,
	useId,
	useRef,
} from 'react';
import { Badge } from '../../components/badge/Badge.tsx';
import { Highlight } from '../../components/highlight/Highlight.tsx';
import { Icon } from '../../icon/Icon.tsx';
import { cx } from '../cx.ts';
import { mergeRefs } from '../merge-refs.ts';
import {
	LIST_WINDOW_THRESHOLD,
	type ListBlock,
	listLayoutOf,
	type ListPiece,
	listRows,
} from './list-window.model.ts';
import {
	flattenOptions,
	isGroup,
	type ListGroup,
	type ListItem,
	type ListOption,
} from './listbox.model.ts';
import { useListWindow } from './use-list-window.hook.ts';
import { optionId } from './use-listbox.hook.ts';
import styles from './Listbox.module.css';

const Option = ({
	id,
	index,
	isActive,
	isSelected,
	multiple,
	option,
	position,
	query,
	size,
}: {
	id: string;
	index: number;
	isActive: boolean;
	isSelected: boolean;
	multiple: boolean;
	option: ListOption;
	query: string;
	/** Its place in its set, said once not every option is in the page. */
	position?: number;
	size?: number;
}) => (
	<div
		aria-disabled={option.disabled || undefined}
		aria-posinset={position}
		aria-selected={isSelected}
		aria-setsize={size}
		className={styles.option}
		data-active={isActive || undefined}
		data-index={index}
		id={id}
		role='option'
	>
		{multiple && <span aria-hidden className={styles.box} />}
		{option.badge && (
			<Badge
				aria-hidden
				className={styles.badge}
				size='sm'
				tone={option.badge.tone}
			>
				{option.badge.text}
			</Badge>
		)}
		<span className={styles.label}>
			<Highlight query={query} text={option.label} />
		</span>
		{!multiple && isSelected && (
			<Icon className={styles.check} name='check' size='sm' />
		)}
	</div>
);

/**
 * An option of the list. Memoized by hand, the one exception to the React
 * Compiler doing it: the compiler keeps a `.map` as a whole, not each of its
 * elements, and an arrow key would draw every option again to move one ring.
 */
const ListboxOption = memo(Option);

/**
 * The options of a picker, drawn: a `listbox` with its options, those of a group
 * under its heading (a `group` named by it, which selects nothing). The selected
 * option carries a check, or a ticked box where several can be (`multiple`); the
 * marked one, a tint, and a ring when the keys put the mark there (not `pointed`); what matches the search, in bold. An option with a
 * `badge` is headed by it, hidden from readers: the label names the option.
 *
 * It only draws: each option carries its place (`data-index`) for whoever
 * listens to the presses, and the keyboard is of whoever has the focus
 * (useListbox).
 *
 * @returns listbox
 */
export const Listbox = ({
	id,
	active,
	className,
	items,
	multiple = false,
	pointed = false,
	query = '',
	ref,
	values,
	...props
}: ListboxProps) => {
	const groupId = useId();
	const list = useRef<HTMLDivElement>(null);
	const options = flattenOptions(items);
	const places = new Map(options.map((option, index) => [option, index]));
	const picked = new Set(values);
	const isLong = options.length > LIST_WINDOW_THRESHOLD;
	const rows = isLong
		? listRows(
				items.map((item, at) =>
					isGroup(item)
						? {
								count: item.options.length,
								group: at,
								heading: true,
							}
						: { count: 1 },
				),
			)
		: [];
	const { rowHeight, window } = useListWindow(list, rows.length, isLong);

	const draw = (option: ListOption, position?: number, size?: number) => {
		const index = places.get(option) ?? -1;

		return (
			<ListboxOption
				id={optionId(id, index)}
				index={index}
				isActive={index === active}
				isSelected={picked.has(option.value)}
				key={option.value}
				multiple={multiple}
				option={option}
				position={position}
				query={query}
				size={size}
			/>
		);
	};

	const group = (at: number, item: ListGroup, children: ReactNode) => (
		<div
			aria-labelledby={`${groupId}-${at}`}
			className={styles.group}
			key={`group-${item.label}`}
			role='group'
		>
			{children}
		</div>
	);

	const heading = (at: number, item: ListGroup) => (
		<div
			className={styles.heading}
			id={`${groupId}-${at}`}
			key={`heading-${item.label}`}
			role='presentation'
		>
			{item.label}
		</div>
	);

	/** A row of a long list, or the room of those that are not in the page. */
	const piece = (part: ListPiece, order: number) => {
		if (part.gap !== undefined)
			return (
				<div
					aria-hidden
					className={styles.gap}
					key={`gap-${order}`}
					style={{ blockSize: part.gap * rowHeight }}
				/>
			);

		const row = rows[part.row]!;
		const item = items[row.group ?? -1];

		if (row.heading && item && isGroup(item))
			return heading(row.group!, item);

		return draw(options[row.index!]!, row.position, row.size);
	};

	const block = (part: ListBlock, order: number) => {
		if (!('group' in part)) return piece(part, order);

		const item = items[part.group];

		return item && isGroup(item)
			? group(part.group, item, part.pieces.map(piece))
			: undefined;
	};

	return (
		<div
			{...props}
			aria-multiselectable={multiple || undefined}
			className={cx(styles.root, className)}
			data-pointed={pointed || undefined}
			id={id}
			ref={mergeRefs(list, ref)}
			role='listbox'
		>
			{isLong
				? listLayoutOf(rows, window, [
						rows.findIndex((row) => row.index === active),
					]).map(block)
				: items.map((item, index) =>
						isGroup(item)
							? group(index, item, [
									heading(index, item),
									...item.options.map((option) =>
										draw(option),
									),
								])
							: draw(item),
					)}
		</div>
	);
};

export interface ListboxProps extends Omit<
	ComponentProps<'div'>,
	'id' | 'role'
> {
	id: string;
	/** The place of the marked option, among those shown; -1 for none. */
	active: number;
	/** The options shown, grouped or not. */
	items: readonly ListItem[];
	/** The values selected. */
	values: readonly string[];
	/** Several options can be selected: each one shows a box. */
	multiple?: boolean;
	/** The mark follows a pointer, not the keys: it has no ring. */
	pointed?: boolean;
	/** What was searched, to mark it in each option. */
	query?: string;
}
