import { fold } from '../../internal/fold.ts';
import { type TreeNode } from '../tree/tree.model.ts';

/** A node the field knows, and the node it hangs from. */
export interface IndexedNode {
	parentId: string | undefined;
	node: TreeNode;
}

/** The children loaded on demand, by the id of the node they were loaded for. */
export type LoadedChildren = ReadonlyMap<string, readonly TreeNode[]>;

const childrenOf = (node: TreeNode, loaded: LoadedChildren) =>
	node.children ?? loaded.get(node.id);

/**
 * Every node the field knows (those given, and those loaded since), by its id, with
 * the node it hangs from: what names a value, and what tells a parent.
 *
 * @param nodes - the roots
 * @param loaded - the children loaded on demand
 *
 * @returns the nodes by id, in the order of the tree
 */
export const indexNodes = (
	nodes: readonly TreeNode[],
	loaded: LoadedChildren,
) => {
	const index = new Map<string, IndexedNode>();
	const walk = (level: readonly TreeNode[], parentId: string | undefined) => {
		for (const node of level) {
			index.set(node.id, { parentId, node });
			walk(childrenOf(node, loaded) ?? [], node.id);
		}
	};

	walk(nodes, undefined);

	return index;
};

/**
 * The labels from the root down to a node: what says where it is.
 *
 * @param id - the node
 * @param index - the nodes known
 *
 * @returns its path, empty for a node not known
 */
export const pathOf = (id: string, index: ReadonlyMap<string, IndexedNode>) => {
	const path: string[] = [];

	for (
		let entry = index.get(id);
		entry;
		entry =
			entry.parentId === undefined ? undefined : index.get(entry.parentId)
	)
		path.unshift(entry.node.label);

	return path;
};

/**
 * The tree a search leaves: a node whose label or description holds the words
 * (accents and case aside) stays whole, so it can still be opened; one that does
 * not stays only to hold a match under it, with those alone, and opens. A node
 * still to load is searched by its own words.
 *
 * @param nodes - the roots
 * @param loaded - the children loaded on demand
 * @param query - what was typed
 *
 * @returns the nodes left, and the ids of those to open to show the matches
 */
export const filterTree = (
	nodes: readonly TreeNode[],
	loaded: LoadedChildren,
	query: string,
) => {
	const words = fold(query.trim());

	if (!words) return { expand: [] as string[], nodes };

	const expand: string[] = [];
	const matches = (node: TreeNode) =>
		fold(node.label).includes(words) ||
		fold(node.description ?? '').includes(words);
	const keep = (level: readonly TreeNode[]): TreeNode[] =>
		level.flatMap((node) => {
			if (matches(node)) return [node];

			const kept = keep(childrenOf(node, loaded) ?? []);

			if (kept.length === 0) return [];

			expand.push(node.id);

			return [{ ...node, children: kept, hasChildren: false }];
		});
	const left = keep(nodes);

	return { expand, nodes: left };
};

/**
 * The checked nodes a summary names: a checked parent stands for all it holds, so
 * only those whose parent is not checked are named.
 *
 * @param checked - the checked ids, parents included
 * @param index - the nodes known
 *
 * @returns the ids to name, in the order given
 */
export const topChecked = (
	checked: readonly string[],
	index: ReadonlyMap<string, IndexedNode>,
) => {
	const set = new Set(checked);

	return checked.filter((id) => {
		const parentId = index.get(id)?.parentId;

		return parentId === undefined || !set.has(parentId);
	});
};
