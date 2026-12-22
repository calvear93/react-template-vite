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
import { revealOption } from '../../internal/listbox/use-list-window.hook.ts';
import { usePanelDismiss } from '../../internal/use-panel-dismiss.hook.ts';
import { type TreeNode } from '../tree/tree.model.ts';
import {
	filterTree,
	indexNodes,
	type LoadedChildren,
	pathOf,
	topChecked,
	withLoaded,
} from './tree-select.model.ts';

/** The children loaded are in the tree already (`withLoaded`). */
const NOTHING_LOADED: LoadedChildren = new Map();

/** The ids in either list, each once, in the order met. */
const union = (one: readonly string[], other: readonly string[]) => [
	...new Set([...one, ...other]),
];

/**
 * The node a key or a press picks; none on a disabled one, on the row to load again or,
 * unless parents are picked too, on one that opens.
 */
const nodeOf = (target: EventTarget, pickParents: boolean) => {
	const item = (target as Element).closest<HTMLElement>('[role="treeitem"]');

	if (!item || item.getAttribute('aria-disabled') === 'true') return;
	if (!pickParents && item.hasAttribute('aria-expanded')) return;

	return item.dataset.node;
};

/**
 * Scrolls the box of the tree so what a node holds is in sight, as far as the node stays
 * in it: one opened at the bottom would seem to hold nothing.
 *
 * @returns whether its children were there
 */
const revealChildren = (tree: HTMLElement, id: string) => {
	const items = [...tree.querySelectorAll<HTMLElement>('[role="treeitem"]')];
	const at = items.findIndex((item) => item.dataset.node === id);
	const node = items[at];
	const box = tree.parentElement;

	if (!node || !box) return false;

	const levelOf = (item: HTMLElement) => Number(item.ariaLevel);
	const after = items.slice(at + 1);
	const end = after.findIndex((item) => levelOf(item) <= levelOf(node));
	const last = (end === -1 ? after : after.slice(0, end)).at(-1);

	if (!last) return false;

	const view = box.getBoundingClientRect();
	const hidden = last.getBoundingClientRect().bottom - view.bottom;
	const room = node.getBoundingClientRect().top - view.top;

	if (hidden > 0) box.scrollTop += Math.min(hidden, room);

	return true;
};

/**
 * The behaviour of a TreeSelect: its tree open or closed, what is typed in its
 * search and the tree it leaves (the matches opened, and the nodes the person had
 * open back once it is cleared), the children loaded on demand (kept: a value under
 * them is named, and they are not asked for again), what picking does (one node:
 * picked and closed; several: the boxes of the tree), and the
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
	pickParents = false,
	root,
	search,
	searchable,
	tree,
	trigger,
	values,
}: UseTreeSelectOptions) => {
	const treeId = useId();
	const isSpaceTaken = useRef(false);
	// the node just opened, until its children are there (they may have to load)
	const opened = useRef<string>(undefined);
	const [isOpen, setIsOpen] = useState(false);
	const [query, setQuery] = useState('');
	const [expanded, setExpanded] = useState<readonly string[]>([]);
	// what is open while something is searched: it leaves the other as it was
	const [searched, setSearched] = useState<readonly string[]>([]);
	const [loaded, setLoaded] = useState<LoadedChildren>(new Map());
	const isSearching = query.trim() !== '';
	const source = withLoaded(nodes, loaded);
	const index = indexNodes(nodes, loaded);
	// the same answer `search` got for this text: the tree is filtered once for each
	const shown = filterTree(source, NOTHING_LOADED, query);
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
	const tabStop = () =>
		tree.current?.querySelector<HTMLElement>('[tabindex="0"]') ?? null;
	const focusTree = () => tabStop()?.focus();

	const focusOnOpen = useEffectEvent(() => {
		if (searchable) {
			search.current?.focus();
			// the Tab stop of the tree is what is chosen: in sight, though the focus is not there
			revealOption(tabStop());
		} else focusTree();
	});

	// the search box takes the focus when the tree opens, or the tree itself
	useEffect(() => {
		if (isOpen) focusOnOpen();
	}, [isOpen]);

	useEffect(() => {
		const id = opened.current;

		if (
			id !== undefined &&
			tree.current &&
			revealChildren(tree.current, id)
		)
			opened.current = undefined;
	});

	const changeExpanded = (next: readonly string[]) => {
		const before = isSearching ? searched : expanded;

		opened.current = next.find((id) => !before.includes(id));

		if (isSearching) setSearched(next);
		else setExpanded(next);
	};

	const pick = (target: EventTarget) => {
		const id = nodeOf(target, pickParents);

		if (id === undefined) return false;

		onValuesChange([id]);
		close(true);

		return true;
	};

	return {
		treeId,
		expanded: isSearching ? searched : expanded,
		handleBlur: dismiss.closeOnBlur,
		isOpen,
		named,
		query,
		setExpanded: changeExpanded,
		shown: shown.nodes,
		source,
		/** Where the keys go into the tree: the first match, while something is searched. */
		startAt: shown.first,
		summary,
		title,
		/** The children of a node, loaded and kept: a value under them gets its name. */
		load:
			loadChildren &&
			(async (node: TreeNode, signal: AbortSignal) => {
				const children = await loadChildren(node, signal);

				// closed meanwhile: the tree did not take them (nor check them with their parent)
				if (!signal.aborted)
					setLoaded((current) =>
						new Map(current).set(node.id, children),
					);

				return children;
			}),
		clear: () => {
			onValuesChange([]);
			trigger.current?.focus();
		},
		/**
		 * One node: a press on it (not on its chevron) picks it, even the one already
		 * picked. On a parent that is not to pick, the tree hears it and opens it.
		 */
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

			// from the search box, ↓ and Enter go into the tree, to the first match: Enter
			// picks only what has the focus, and never sends the form the field is in
			if (
				event.target === search.current &&
				(event.key === 'ArrowDown' || event.key === 'Enter') &&
				!event.nativeEvent.isComposing
			) {
				event.preventDefault();
				focusTree();
			}
		},
		/** One node: Enter or Space on it picks it and closes. Escape is heard here too: the tree stops its keys. */
		handleKeyDownCapture: (event: KeyboardEvent) => {
			if (dismiss.closeOnEscape(event, trigger.current)) return;
			if (checkable || (event.key !== 'Enter' && event.key !== ' '))
				return;

			isSpaceTaken.current = pick(event.target) && event.key === ' ';
		},
		handleKeyUp: (event: KeyboardEvent) => {
			// a Space that picked a node is not also the click of the field it went back to
			if (event.key === ' ' && isSpaceTaken.current)
				event.preventDefault();

			isSpaceTaken.current = false;
		},
		search: (text: string) => {
			setQuery(text);
			// what matches is in sight: the nodes above it open
			setSearched(filterTree(source, NOTHING_LOADED, text).expand);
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
	/** One node: a parent is picked too, and only its chevron opens it. */
	pickParents: boolean | undefined;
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
