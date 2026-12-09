import {
	type KeyboardEvent,
	type MouseEvent,
	type RefObject,
	useEffect,
	useEffectEvent,
	useId,
	useRef,
	useState,
} from 'react';
import { usePanelDismiss } from '../../internal/use-panel-dismiss.hook.ts';
import { type TreeNode } from '../tree/tree.model.ts';
import {
	filterTree,
	indexNodes,
	type LoadedChildren,
	pathOf,
	topChecked,
} from './tree-select.model.ts';

/** The ids in either list, each once, in the order met. */
const union = (one: readonly string[], other: readonly string[]) => [
	...new Set([...one, ...other]),
];

/** The node a key or a press is on, unless it is disabled or the row to load again. */
const nodeOf = (target: EventTarget) => {
	const item = (target as Element).closest<HTMLElement>('[role="treeitem"]');

	if (!item || item.getAttribute('aria-disabled') === 'true') return;

	return item.dataset.node;
};

/**
 * The behaviour of a TreeSelect: its tree open or closed, what is typed in its
 * search and the tree it leaves (the matches opened), the nodes open, the
 * children loaded on demand (kept, so a value under them is named), what picking
 * does (one node: picked and closed; several: the boxes of the tree), and the
 * focus: the search box or the tree when it opens, the field when it closes. A
 * press or a focus outside closes it; Escape closes it alone (not the dialog it
 * may be in).
 *
 * @param options - the nodes, the values, the mode and the elements involved
 *
 * @returns the state of the field and its handlers
 */
export const useTreeSelect = ({
	checkable,
	loadChildren,
	nodes,
	onValuesChange,
	root,
	search,
	searchable,
	tree,
	trigger,
	values,
}: UseTreeSelectOptions) => {
	const treeId = useId();
	const isSpaceTaken = useRef(false);
	const [isOpen, setIsOpen] = useState(false);
	const [query, setQuery] = useState('');
	const [expanded, setExpanded] = useState<readonly string[]>([]);
	const [loaded, setLoaded] = useState<LoadedChildren>(new Map());
	const index = indexNodes(nodes, loaded);
	// the same answer `search` got for this text: the tree is filtered once for each
	const shown = filterTree(nodes, loaded, query);
	// several: a checked parent stands for all it holds
	const named = checkable ? topChecked(values, index) : values;
	// a value not known yet (under a node still to load) is said by its id
	const summary = named
		.map((id) => index.get(id)?.node.label ?? id)
		.join(', ');
	// one node: its whole path; several: what the field may have cut
	const title =
		(checkable ? summary : pathOf(values[0] ?? '', index).join(' › ')) ||
		undefined;

	const close = (returnFocus: boolean) => {
		setIsOpen(false);

		if (returnFocus) trigger.current?.focus();
	};

	const open = () => {
		// what is chosen is in sight: the nodes above it open
		const above = values.flatMap((id) => {
			const ids: string[] = [];

			for (
				let parent = index.get(id)?.parentId;
				parent !== undefined;
				parent = index.get(parent)?.parentId
			)
				ids.push(parent);

			return ids;
		});

		setQuery('');
		setExpanded((current) => union(current, above));
		setIsOpen(true);
	};

	const dismiss = usePanelDismiss({
		isOpen,
		root,
		close: () => setIsOpen(false),
	});

	/** The node the tree's Tab stop is on: where the keys go into the tree. */
	const focusTree = () =>
		tree.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus();

	const focusOnOpen = useEffectEvent(() => {
		if (searchable) search.current?.focus();
		else focusTree();
	});

	// the search box takes the focus when the tree opens, or the tree itself
	useEffect(() => {
		if (isOpen) focusOnOpen();
	}, [isOpen]);

	const pick = (target: EventTarget) => {
		const id = nodeOf(target);

		if (id === undefined) return;

		onValuesChange([id]);
		close(true);
	};

	return {
		treeId,
		expanded,
		handleBlur: dismiss.closeOnBlur,
		isOpen,
		named,
		query,
		setExpanded,
		shown: shown.nodes,
		summary,
		title,
		/** The children of a node, loaded and kept: a value under them gets its name. */
		load:
			loadChildren &&
			(async (node: TreeNode, signal: AbortSignal) => {
				const children = await loadChildren(node, signal);

				setLoaded((current) => new Map(current).set(node.id, children));

				return children;
			}),
		clear: () => {
			onValuesChange([]);
			trigger.current?.focus();
		},
		/** One node: a press on it (not on its chevron) picks it, even the one already picked. */
		handleClickCapture: (event: MouseEvent) => {
			if (checkable) return;
			if ((event.target as Element).closest('[data-toggle]')) return;

			pick(event.target);
		},
		handleKeyDown: (event: KeyboardEvent) => {
			const isTrigger = event.target === trigger.current;

			if (!isOpen) {
				// the arrows open the tree; Enter and Space do, as the click of the button
				if (isTrigger && /^Arrow(?:Down|Up)$/u.test(event.key)) {
					event.preventDefault();
					open();
				}

				return;
			}

			// Escape closes the tree, not the dialog it may be in
			if (dismiss.closeOnEscape(event, trigger.current)) return;

			// from the search box, ↓ goes into the tree
			if (event.target === search.current && event.key === 'ArrowDown') {
				event.preventDefault();
				focusTree();
			}
		},
		/** One node: Enter or Space on it picks it and closes. Escape is heard here too: the tree stops its keys. */
		handleKeyDownCapture: (event: KeyboardEvent) => {
			if (dismiss.closeOnEscape(event, trigger.current)) return;
			if (checkable || (event.key !== 'Enter' && event.key !== ' '))
				return;

			isSpaceTaken.current = event.key === ' ';
			pick(event.target);
		},
		handleKeyUp: (event: KeyboardEvent) => {
			// a Space that picked a node is not also the click of the field it went back to
			if (event.key === ' ' && isSpaceTaken.current)
				event.preventDefault();

			isSpaceTaken.current = false;
		},
		search: (text: string) => {
			const { expand } = filterTree(nodes, loaded, text);

			setQuery(text);
			// what matches is in sight: the nodes above it open
			if (expand.length > 0)
				setExpanded((current) => union(current, expand));
		},
		toggle: () => {
			if (isOpen) close(false);
			else open();
		},
	};
};

export interface UseTreeSelectOptions {
	/** Several nodes, each with a box. */
	checkable: boolean;
	nodes: readonly TreeNode[];
	root: RefObject<HTMLElement | null>;
	search: RefObject<HTMLInputElement | null>;
	searchable: boolean;
	tree: RefObject<HTMLUListElement | null>;
	trigger: RefObject<HTMLButtonElement | null>;
	/** The ids chosen: one, or every checked node, parents included. */
	values: readonly string[];
	onValuesChange: (values: readonly string[]) => void;
	loadChildren?: (
		node: TreeNode,
		signal: AbortSignal,
	) => Promise<readonly TreeNode[]>;
}
