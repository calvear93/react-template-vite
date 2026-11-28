/** A node of a Tree: its own id and label, and its children, known or still to load. */
export interface TreeNode {
	id: string;
	label: string;
	/** Its children, when they are known. */
	children?: readonly TreeNode[];
	/** A second line, quieter: a code, a count. */
	description?: string;
	/** Seen but neither selected nor checked. */
	disabled?: boolean;
	/** It has children still to load (`loadChildren` brings them when it opens). */
	hasChildren?: boolean;
}

/** A node as the tree shows it: where it is and what is under it. */
export interface VisibleNode {
	parentId: string | undefined;
	/** 1 at the root. */
	level: number;
	node: TreeNode;
	/** Its place among its siblings, from 1, and how many they are. */
	position: number;
	siblings: number;
}

/** The children of a node: those it brings, or those loaded for it. */
export type ChildrenOf = (node: TreeNode) => readonly TreeNode[] | undefined;

/**
 * Whether a node opens: it has children, known or still to load.
 *
 * @param node - the node
 * @param childrenOf - its children, known or loaded
 *
 * @returns whether it is a parent
 */
export const isParent = (node: TreeNode, childrenOf: ChildrenOf) =>
	Boolean(node.hasChildren) || (childrenOf(node)?.length ?? 0) > 0;

/**
 * The nodes in sight, in their order: the roots, and the children of every open
 * node under an open one.
 *
 * @param nodes - the roots
 * @param expanded - the ids of the open nodes
 * @param childrenOf - the children of a node, known or loaded
 *
 * @returns the nodes in sight, with their level and place
 */
export const visibleNodes = (
	nodes: readonly TreeNode[],
	expanded: ReadonlySet<string>,
	childrenOf: ChildrenOf,
) => {
	const visible: VisibleNode[] = [];
	const walk = (
		level: readonly TreeNode[],
		depth: number,
		parentId: string | undefined,
	) => {
		for (const [index, node] of level.entries()) {
			visible.push({
				parentId,
				level: depth,
				node,
				position: index + 1,
				siblings: level.length,
			});

			const children = childrenOf(node);

			if (expanded.has(node.id) && children)
				walk(children, depth + 1, node.id);
		}
	};

	walk(nodes, 1, undefined);

	return visible;
};

/**
 * A node and every node under it that is known.
 *
 * @param node - the node
 * @param childrenOf - the children of a node, known or loaded
 *
 * @returns the ids, the node's first
 */
export const subtreeIds = (node: TreeNode, childrenOf: ChildrenOf) => {
	const ids = [node.id];

	for (const child of childrenOf(node) ?? [])
		ids.push(...subtreeIds(child, childrenOf));

	return ids;
};

/**
 * The ids of a set in the order of the tree; an id the tree does not know (a node
 * not loaded) goes last, as it was.
 *
 * @param nodes - the roots
 * @param ids - the ids to order
 * @param childrenOf - the children of a node, known or loaded
 *
 * @returns the ids, ordered
 */
export const inTreeOrder = (
	nodes: readonly TreeNode[],
	ids: ReadonlySet<string>,
	childrenOf: ChildrenOf,
) => {
	const ordered: string[] = [];
	const seen = new Set<string>();
	const walk = (level: readonly TreeNode[]) => {
		for (const node of level) {
			if (ids.has(node.id)) {
				ordered.push(node.id);
				seen.add(node.id);
			}

			walk(childrenOf(node) ?? []);
		}
	};

	walk(nodes);

	for (const id of ids) if (!seen.has(id)) ordered.push(id);

	return ordered;
};

/**
 * The checked nodes once one is checked or unchecked: the node and all it holds
 * follow it, and then every parent is checked only when all its children are.
 * Disabled nodes keep their state.
 *
 * @param nodes - the roots
 * @param checked - the ids checked before
 * @param target - the node pressed
 * @param isChecked - whether it becomes checked
 * @param childrenOf - the children of a node, known or loaded
 *
 * @returns the ids checked after, parents included, in the order of the tree
 */
export const toggleChecked = (
	nodes: readonly TreeNode[],
	checked: readonly string[],
	target: TreeNode,
	isChecked: boolean,
	childrenOf: ChildrenOf,
) => {
	const next = new Set(checked);
	const follow = (node: TreeNode) => {
		if (node.disabled) return;

		if (isChecked) next.add(node.id);
		else next.delete(node.id);

		for (const child of childrenOf(node) ?? []) follow(child);
	};

	follow(target);

	// a parent is checked when all its children are (one with no known child keeps its state)
	const settle = (node: TreeNode): boolean => {
		const children = childrenOf(node) ?? [];

		if (children.length === 0) return next.has(node.id);

		let isFull = true;

		for (const child of children) if (!settle(child)) isFull = false;

		if (!node.disabled) {
			if (isFull) next.add(node.id);
			else next.delete(node.id);
		}

		return next.has(node.id);
	};

	for (const node of nodes) settle(node);

	return inTreeOrder(nodes, next, childrenOf);
};

/**
 * Whether a node is checked, unchecked or in part (some of what it holds is).
 *
 * @param node - the node
 * @param checked - the checked ids
 * @param childrenOf - the children of a node, known or loaded
 *
 * @returns its state, as `aria-checked` says it
 */
export const checkState = (
	node: TreeNode,
	checked: ReadonlySet<string>,
	childrenOf: ChildrenOf,
): 'false' | 'mixed' | 'true' => {
	if (checked.has(node.id)) return 'true';

	const hasSome = (parent: TreeNode): boolean =>
		(childrenOf(parent) ?? []).some(
			(child) => checked.has(child.id) || hasSome(child),
		);

	return hasSome(node) ? 'mixed' : 'false';
};

/** The state of a node as `aria-checked` says it. */
export type CheckState = 'false' | 'mixed' | 'true';

/**
 * The state of every known node in one pass, from the leaves up: what `checkState`
 * says of each, without walking a subtree again for every node above it.
 *
 * @param nodes - the roots
 * @param checked - the checked ids
 * @param childrenOf - the children of a node, known or loaded
 *
 * @returns the state of each known node, by its id
 */
export const checkStates = (
	nodes: readonly TreeNode[],
	checked: ReadonlySet<string>,
	childrenOf: ChildrenOf,
) => {
	const states = new Map<string, CheckState>();

	/** Whether the node or anything under it is checked; its state written on the way up. */
	const visit = (node: TreeNode): boolean => {
		let hasSome = false;

		for (const child of childrenOf(node) ?? [])
			if (visit(child)) hasSome = true;

		const isChecked = checked.has(node.id);

		states.set(node.id, isChecked ? 'true' : hasSome ? 'mixed' : 'false');

		return isChecked || hasSome;
	};

	for (const node of nodes) visit(node);

	return states;
};
