import { fold } from '../../internal/fold.ts';
import { hasWords, searchWords } from '../../internal/search.ts';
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

/** What a search compares of each node, kept with the texts it was folded from. */
const FOLDS = new WeakMap<
	TreeNode,
	{ description: string | undefined; label: string; text: string }
>();

/** The label and the description of a node, folded once, and again if one of them changes. */
const foldedText = (node: TreeNode) => {
	const known = FOLDS.get(node);

	if (known?.label === node.label && known.description === node.description)
		return known.text;

	const text = fold(`${node.label} ${node.description ?? ''}`);

	FOLDS.set(node, { description: node.description, label: node.label, text });

	return text;
};

/** What a search leaves of a tree: the nodes, and the ids of those to open to show the matches. */
export interface FilteredTree {
	expand: readonly string[];
	nodes: readonly TreeNode[];
}

/** The last search of each tree: the field asks for it when it is typed and when it is drawn. */
const FILTERED = new WeakMap<
	readonly TreeNode[],
	{ loaded: LoadedChildren; query: string; result: FilteredTree }
>();

/**
 * The tree a search leaves: a node whose label and description hold every word
 * typed (in any order, accents and case aside) stays whole, so it can still be
 * opened; one that does not stays only to hold a match under it, with those
 * alone, and opens. A node still to load is searched by its own words. Asked
 * again for the same nodes and search, it gives what it gave.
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
): FilteredTree => {
	const known = FILTERED.get(nodes);

	if (known?.loaded === loaded && known.query === query) return known.result;

	const words = searchWords(query);
	const expand: string[] = [];
	const keep = (level: readonly TreeNode[]): TreeNode[] =>
		level.flatMap((node) => {
			if (hasWords(foldedText(node), words)) return [node];

			const kept = keep(childrenOf(node, loaded) ?? []);

			if (kept.length === 0) return [];

			expand.push(node.id);

			return [{ ...node, children: kept, hasChildren: false }];
		});
	const result = { expand, nodes: words.length === 0 ? nodes : keep(nodes) };

	FILTERED.set(nodes, { loaded, query, result });

	return result;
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
