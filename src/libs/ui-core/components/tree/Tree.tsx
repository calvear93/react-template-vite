import {
	type ComponentProps,
	type CSSProperties,
	memo,
	type ReactNode,
	useId,
} from 'react';
import { type UiTexts } from '../../i18n/en.ts';
import { useTexts } from '../../i18n/texts.hook.ts';
import { Icon } from '../../icon/Icon.tsx';
import { cx } from '../../internal/cx.ts';
import { defined } from '../../internal/defined.ts';
import { Spinner } from '../spinner/Spinner.tsx';
import { retryKey, useTree, type UseTreeOptions } from './tree.hook.ts';
import { type CheckState, type TreeNode } from './tree.model.ts';
import styles from './Tree.module.css';

export type { TreeNode } from './tree.model.ts';

/** The indentation of a row, by its level from 0. */
const indent = (level: number) =>
	({ '--ui-tree-level': level }) as CSSProperties;

/** The chevron of a parent (a press on it only opens or closes), or its room on a leaf. */
const Chevron = ({
	expanded,
	texts,
}: {
	expanded: boolean | undefined;
	texts: UiTexts['tree'];
}) =>
	expanded === undefined ? (
		<span aria-hidden className={styles.toggle} />
	) : (
		<span
			aria-hidden
			className={styles.toggle}
			data-toggle
			title={expanded ? texts.collapse : texts.expand}
		>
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
const RetryItem = ({
	labelId,
	depth,
	isTabStop,
	items,
	node,
	selectable,
	texts,
}: {
	labelId: string;
	depth: number;
	isTabStop: boolean;
	items: Map<string, HTMLElement>;
	node: TreeNode;
	selectable: boolean | undefined;
	texts: UiTexts['tree'];
}) => (
	<li
		aria-labelledby={labelId}
		aria-level={depth}
		aria-posinset={1}
		aria-selected={selectable ? false : undefined}
		aria-setsize={1}
		className={styles.item}
		data-retry={node.id}
		ref={registerIn(items, retryKey(node.id))}
		role='treeitem'
		tabIndex={isTabStop ? 0 : -1}
	>
		<div
			className={cx(styles.row, styles.failed)}
			style={indent(depth - 1)}
		>
			<Chevron expanded={undefined} texts={texts} />
			<span id={labelId}>
				{texts.failed}{' '}
				<span className={styles.retry}>{texts.retry}</span>
			</span>
		</div>
	</li>
);

/** A node of the tree as a row, with the group of its children under it when it is open. */
const Row = ({
	checked,
	depth,
	expanded,
	group,
	hasFailed,
	isLoading,
	isRetryTabStop,
	isTabStop,
	itemKey,
	items,
	node,
	position,
	renderLabel,
	selectable,
	selected,
	setSize,
	texts,
}: {
	checked: CheckState | undefined;
	depth: number;
	expanded: boolean | undefined;
	/** The rows of its children, drawn by the tree (nothing while it is closed). */
	group: ReactNode;
	hasFailed: boolean;
	isLoading: boolean;
	isRetryTabStop: boolean;
	isTabStop: boolean;
	/** The prefix of the ids of its label and its description. */
	itemKey: string;
	items: Map<string, HTMLElement>;
	node: TreeNode;
	position: number;
	renderLabel: ((node: TreeNode) => ReactNode) | undefined;
	selectable: boolean | undefined;
	selected: boolean | undefined;
	setSize: number;
	texts: UiTexts['tree'];
}) => (
	<li
		aria-busy={isLoading || undefined}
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
			<Chevron expanded={expanded} texts={texts} />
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
			{isLoading && (
				<Spinner className={styles.spinner} label={texts.loading} />
			)}
		</div>

		{hasFailed && (
			<ul className={styles.group} role='group'>
				<RetryItem
					depth={depth + 1}
					isTabStop={isRetryTabStop}
					items={items}
					labelId={`${itemKey}-retry`}
					node={node}
					selectable={selectable}
					texts={texts}
				/>
			</ul>
		)}

		{group && (
			<ul className={styles.group} role='group'>
				{group}
			</ul>
		)}
	</li>
);

/**
 * A row of the tree. Memoized by hand, the one exception to the React Compiler doing
 * it: the compiler keeps a `.map` as a whole, not each of its elements, and every
 * move of the focus drew each row of a big tree again. Its props are values and
 * things that stay; the tree hears the presses and the keys of all of them.
 */
const TreeItem = memo(Row);

/**
 * A hierarchy to browse: the chapters of CIE-10, the units of an organization. Each
 * parent opens in place; the tree is one Tab stop, and the keys are those of a
 * tree: ↑ ↓ through what is in sight, → opens or goes in, ← closes or goes up,
 * Home and End, `*` opens the siblings, and a letter (or a word typed quickly)
 * goes to the next node that starts with it, accents aside.
 *
 * `selectable` lets one node be chosen (`value`); `checkable` gives each a box,
 * and checking a parent checks all it holds, so a parent is in part when some of
 * it is (`checked` lists every checked node, parents included). Without either, a
 * press opens and closes. A node with `hasChildren` gets them from `loadChildren`
 * the first time it opens: busy while they come, with a row to try again if they
 * fail; a checked node brings them checked.
 *
 * @example
 * ```tsx
 * <Tree label='Capítulos CIE-10' nodes={chapters} selectable value={code} onValueChange={setCode} />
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
	loadChildren,
	nodes,
	onCheckedChange,
	onExpandedChange,
	onValueChange,
	renderLabel,
	selectable,
	value,
	...props
}: TreeProps) => {
	const id = useId();
	const texts = { ...useTexts().tree, ...defined(labels) };
	const tree = useTree({
		checkable,
		checked,
		defaultChecked,
		defaultExpanded,
		defaultValue,
		expanded,
		loadChildren,
		nodes,
		onCheckedChange,
		onExpandedChange,
		onValueChange,
		selectable,
		value,
	});

	const renderLevel = (
		level: readonly TreeNode[],
		depth: number,
	): ReactNode =>
		level.map((node, index) => {
			const state = tree.stateOf(node);
			const children = tree.childrenOf(node) ?? [];

			return (
				<TreeItem
					checked={state.checked}
					depth={depth}
					expanded={state.expanded}
					group={
						state.expanded && children.length > 0
							? renderLevel(children, depth + 1)
							: undefined
					}
					hasFailed={state.hasFailed}
					isLoading={state.isLoading}
					isRetryTabStop={tree.tabStop === retryKey(node.id)}
					isTabStop={tree.tabStop === node.id}
					itemKey={`${id}-${depth}-${index}`}
					items={tree.items}
					key={node.id}
					node={node}
					position={index + 1}
					renderLabel={renderLabel}
					selectable={selectable}
					selected={state.selected}
					setSize={level.length}
					texts={texts}
				/>
			);
		});

	return (
		<ul
			aria-label={label}
			aria-multiselectable={checkable || undefined}
			className={cx(styles.root, className)}
			onClick={tree.handleClick}
			onFocus={tree.handleFocus}
			onKeyDown={tree.handleKeyDown}
			role='tree'
			{...props}
		>
			{renderLevel(nodes, 1)}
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
