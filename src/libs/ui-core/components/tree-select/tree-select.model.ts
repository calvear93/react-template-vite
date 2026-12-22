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
 * The tree with the children loaded so far in their place: a tree drawn again does not
 * ask for them twice.
 *
 * @param nodes - the roots
 * @param loaded - the children loaded on demand
 *
 * @returns the roots, the same ones while nothing was loaded
 */
export const withLoaded = (
	nodes: readonly TreeNode[],
	loaded: LoadedChildren,
): readonly TreeNode[] =>
	loaded.size === 0
		? nodes
		: nodes.map((node) => {
				const children = childrenOf(node, loaded);

				return children
					? { ...node, children: withLoaded(children, loaded) }
					: node;
			});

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
	/** The first match that is not disabled: where the keys go from the search. */
	first: string | undefined;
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
 * opened (and is, when it holds another match); one that does not stays only to hold a match under it, with those
 * alone, and opens. A node still to load is searched by its own words. Asked
 * again for the same nodes and search, it gives what it gave.
 *
 * @param nodes - the roots
 * @param loaded - the children loaded on demand
 * @param query - what was typed
 *
 * @returns the nodes left, the ids of those to open to show the matches, and the first match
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
	let first: string | undefined;
	const keep = (level: readonly TreeNode[]): TreeNode[] =>
		level.flatMap((node) => {
			const isMatch = hasWords(foldedText(node), words);

			if (isMatch && !node.disabled) first ??= node.id;

			const kept = keep(childrenOf(node, loaded) ?? []);

			if (kept.length > 0) expand.push(node.id);
			if (isMatch) return [node];
			if (kept.length === 0) return [];

			return [{ ...node, children: kept, hasChildren: false }];
		});
	const left = words.length === 0 ? nodes : keep(nodes);
	const result = { expand, first, nodes: left };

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
