import {
	type ComponentProps,
	type CSSProperties,
	memo,
	type ReactNode,
	useId,
	useRef,
} from 'react';
import { type UiTexts } from '../../i18n/en.ts';
import { useTexts } from '../../i18n/texts.hook.ts';
import { Icon } from '../../icon/Icon.tsx';
import { cx } from '../../internal/cx.ts';
import { defined } from '../../internal/defined.ts';
import { mergeRefs } from '../../internal/merge-refs.ts';
import { Spinner } from '../spinner/Spinner.tsx';
import { useTreeWindow } from './tree-window.hook.ts';
import { type TreeRow, useTree, type UseTreeOptions } from './tree.hook.ts';
import { type CheckState, type TreeNode } from './tree.model.ts';
import styles from './Tree.module.css';

export type { TreeNode } from './tree.model.ts';

/** The indentation of a row, by its level from 0. */
const indent = (level: number) =>
	({ '--ui-tree-level': level }) as CSSProperties;

/** The chevron of a parent (a press on it only opens or closes), or its room on a leaf. */
const Chevron = ({ title }: { title: string | undefined }) =>
	title === undefined ? (
		<span aria-hidden className={styles.toggle} />
	) : (
		<span aria-hidden className={styles.toggle} data-toggle title={title}>
			<Icon name='chevron-right' size='sm' />
		</span>
	);

/** Keeps the element of a row in the tree's map while it is in the page, to move the focus to. */
const registerIn =
	(items: Map<string, HTMLElement>, key: string) =>
	(element: HTMLElement | null) => {
		if (element) items.set(key, element);

		return () => {
			items.delete(key);
		};
	};

/** The row under a node whose children failed to load: Enter or a press loads them again (the tree hears them). */
const RetryRow = ({
	labelId,
	nodeId,
	depth,
	failed,
	isTabStop,
	itemKey,
	items,
	retry,
	selectable,
}: {
	labelId: string;
	/** The node whose children failed. */
	nodeId: string;
	depth: number;
	failed: string;
	isTabStop: boolean;
	/** What the tree knows the row by. */
	itemKey: string;
	items: Map<string, HTMLElement>;
	retry: string;
	selectable: boolean | undefined;
}) => (
	<li
		aria-labelledby={labelId}
		aria-level={depth}
		aria-posinset={1}
		aria-selected={selectable ? false : undefined}
		aria-setsize={1}
		className={styles.item}
		data-retry={nodeId}
		ref={registerIn(items, itemKey)}
		role='treeitem'
		tabIndex={isTabStop ? 0 : -1}
	>
		<div
			className={cx(styles.row, styles.failed)}
			style={indent(depth - 1)}
		>
			<Chevron title={undefined} />
			<span id={labelId}>
				{failed} <span className={styles.retry}>{retry}</span>
			</span>
		</div>
	</li>
);

/** A node of the tree as a row: its level says what it hangs from, the rows under it are its children. */
const Row = ({
	checked,
	depth,
	expanded,
	isTabStop,
	itemKey,
	items,
	loading,
	node,
	position,
	renderLabel,
	selected,
	setSize,
	toggle,
}: {
	checked: CheckState | undefined;
	depth: number;
	expanded: boolean | undefined;
	isTabStop: boolean;
	/** The prefix of the ids of its label and its description. */
	itemKey: string;
	items: Map<string, HTMLElement>;
	/** The name of its spinner while its children load; none when they do not. */
	loading: string | undefined;
	node: TreeNode;
	position: number;
	renderLabel: ((node: TreeNode) => ReactNode) | undefined;
	selected: boolean | undefined;
	setSize: number;
	/** What its chevron does, said on hover; none on a leaf. */
	toggle: string | undefined;
}) => (
	<li
		aria-busy={loading !== undefined || undefined}
		aria-checked={checked}
		aria-describedby={node.description && `${itemKey}-description`}
		aria-disabled={node.disabled}
		aria-expanded={expanded}
		aria-labelledby={`${itemKey}-label`}
		aria-level={depth}
		aria-posinset={position}
		aria-selected={selected}
		aria-setsize={setSize}
		className={styles.item}
		data-node={node.id}
		ref={registerIn(items, node.id)}
		role='treeitem'
		tabIndex={isTabStop ? 0 : -1}
	>
		<div className={styles.row} style={indent(depth - 1)}>
			<Chevron title={toggle} />
			{checked && (
				<span
					aria-hidden
					className={styles.check}
					data-state={checked}
				/>
			)}
			<span className={styles.text}>
				<span className={styles.label} id={`${itemKey}-label`}>
					{renderLabel ? renderLabel(node) : node.label}
				</span>
				{node.description && (
					<span
						className={styles.description}
						id={`${itemKey}-description`}
					>
						{node.description}
					</span>
				)}
			</span>
			{loading !== undefined && (
				<Spinner className={styles.spinner} label={loading} />
			)}
		</div>
	</li>
);

/**
 * The rows of the tree. Memoized by hand, the one exception to the React Compiler
 * doing it: the compiler keeps a `.map` as a whole, not each of its elements, and
 * every move of the focus drew each row of a big tree again. Their props are values
 * and things that stay (texts, not the object of them; no element); the tree hears
 * the presses and the keys of all of them.
 */
const TreeItem = memo(Row);
const RetryItem = memo(RetryRow);

/** Whether a row is a tall one: a node with a description under its label. */
const isTall = (row: TreeRow) =>
	!row.isRetry && Boolean(row.entry.node.description);

/**
 * A hierarchy to browse: the chapters of CIE-10, the units of an organization. Each
 * parent opens in place; the tree is one Tab stop, and the keys are those of a
 * tree: ↑ ↓ through what is in sight, → opens or goes in, ← closes or goes up,
 * Home and End, `*` opens the siblings, and a letter (or a word typed quickly)
 * goes to the next node that starts with it, accents aside.
 *
 * `selectable` lets one node be chosen (`value`), with `leavesOnly` one that holds
 * nothing (a press on a parent opens it); `checkable` gives each a box,
 * and checking a parent checks all it holds, so a parent is in part when some of
 * it is (`checked` lists every checked node, parents included). Without either, a
 * press opens and closes. A node with `hasChildren` gets them from `loadChildren`
 * the first time it opens: busy while they come, with a row to try again if they
 * fail; a checked node brings them checked.
 *
 * Its rows are one flat list, each saying its level, its place and its set. With
 * more than a hundred in sight it draws those around the scroll (of the box that
 * scrolls it, or of the page) and the one with the focus; the keys reach them all.
 *
 * @example
 * ```tsx
 * <Tree label='ICD-10 chapters' nodes={chapters} selectable value={code} onValueChange={setCode} />
 * <Tree label='Unidades' nodes={units} checkable loadChildren={(node, signal) => api.units(node.id, signal)} />
 * ```
 *
 * @returns tree
 */
export const Tree = ({
	checkable,
	checked,
	className,
	defaultChecked,
	defaultExpanded,
	defaultValue,
	expanded,
	label,
	labels,
	leavesOnly,
	loadChildren,
	nodes,
	onCheckedChange,
	onExpandedChange,
	onValueChange,
	ref,
	renderLabel,
	selectable,
	source,
	startAt,
	value,
	...props
}: TreeProps) => {
	const id = useId();
	const list = useRef<HTMLUListElement>(null);
	const texts = { ...useTexts().tree, ...defined(labels) };
	const tree = useTree({
		checkable,
		checked,
		defaultChecked,
		defaultExpanded,
		defaultValue,
		expanded,
		leavesOnly,
		loadChildren,
		nodes,
		onCheckedChange,
		onExpandedChange,
		onValueChange,
		selectable,
		source,
		startAt,
		value,
	});
	const pieces = useTreeWindow(list, tree.rows.map(isTall), tree.pinned);

	const draw = (at: number) => {
		const { entry, isRetry, key } = tree.rows[at]!;
		const { level, node, position, siblings } = entry;

		if (isRetry)
			return (
				<RetryItem
					depth={level + 1}
					failed={texts.failed}
					isTabStop={tree.tabStop === key}
					itemKey={key}
					items={tree.items}
					key={key}
					labelId={`${id}-${at}-retry`}
					nodeId={node.id}
					retry={texts.retry}
					selectable={selectable}
				/>
			);

		const state = tree.stateOf(node);
		const toggle = state.expanded ? texts.collapse : texts.expand;

		return (
			<TreeItem
				checked={state.checked}
				depth={level}
				expanded={state.expanded}
				isTabStop={tree.tabStop === key}
				itemKey={`${id}-${at}`}
				items={tree.items}
				key={key}
				loading={state.isLoading ? texts.loading : undefined}
				node={node}
				position={position}
				renderLabel={renderLabel}
				selected={state.selected}
				setSize={siblings}
				toggle={state.expanded === undefined ? undefined : toggle}
			/>
		);
	};

	return (
		<ul
			aria-label={label}
			aria-multiselectable={checkable || undefined}
			className={cx(styles.root, className)}
			onClick={tree.handleClick}
			onFocus={tree.handleFocus}
			onKeyDown={tree.handleKeyDown}
			ref={mergeRefs(list, ref)}
			role='tree'
			{...props}
		>
			{pieces.map((piece, order) =>
				piece.gap === undefined ? (
					draw(piece.row)
				) : (
					<li
						aria-hidden
						className={styles.gap}
						key={`gap-${order}`}
						role='presentation'
						style={{ blockSize: piece.gap }}
					/>
				),
			)}
		</ul>
	);
};

export interface TreeProps
	extends
		Omit<
			ComponentProps<'ul'>,
			'children' | 'defaultChecked' | 'defaultValue' | 'onFocus'
		>,
		UseTreeOptions {
	/** The name of the tree, for assistive technology. */
	label: string;
	/** Replaces some of its texts (`tree` of the language). */
	labels?: Partial<UiTexts['tree']>;
	/** Draws the label of a node; what it draws is the node's name. */
	renderLabel?: (node: TreeNode) => ReactNode;
}
