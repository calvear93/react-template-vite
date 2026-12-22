import {
	type FocusEvent,
	type KeyboardEvent,
	type MouseEvent,
	useEffect,
	useEffectEvent,
	useLayoutEffect,
	useRef,
	useState,
} from 'react';
import { fold } from '../../internal/fold.ts';
import { useControllableState } from '../../internal/use-controllable-state.hook.ts';
import {
	checkStates,
	type ChildrenOf,
	isAllChecked,
	isParent,
	toggleChecked,
	type TreeNode,
	type VisibleNode,
	visibleNodes,
} from './tree.model.ts';

const NONE: readonly string[] = [];

/** How long a pause in typing ends a search by its first letters, in ms. */
const TYPEAHEAD_PAUSE = 500;

/** The key of the row that offers to load again the children of a node. */
export const retryKey = (id: string) => `\u0000retry:${id}`;

const ITEM = '[role="treeitem"]';

/** A row of the tree as drawn: a node in sight, or the row that loads its children again. */
export interface TreeRow {
	/** The node of the row; of a retry row, the node whose children failed. */
	entry: VisibleNode;
	isRetry: boolean;
	/** What the row is known by: the id of its node, or `retryKey` of it. */
	key: string;
}

/** The key a row of the tree is known by: its node's id, or the key of its retry row. */
const keyOf = (item: HTMLElement) => {
	const { node, retry } = item.dataset;

	return retry === undefined ? node : retryKey(retry);
};

/** The node last focused; another place to start at takes the Tab stop there. */
const useFocusedNode = (startAt: string | undefined) => {
	const [focused, setFocused] = useState(startAt);
	const [start, setStart] = useState(startAt);

	if (start !== startAt) {
		setStart(startAt);
		setFocused(startAt);
	}

	return [focused, setFocused] as const;
};

/**
 * The behaviour of a Tree: which nodes are open, selected or checked (each its
 * parent's to own, or its own), the children loaded on demand, the one Tab stop
 * and the keys of the tree pattern.
 *
 * @param options - the nodes, the modes and their state
 *
 * @returns what the tree draws, and the handlers it wires
 */
export const useTree = ({
	checkable = false,
	checked,
	defaultChecked = NONE,
	defaultExpanded = NONE,
	defaultValue = null,
	expanded,
	leavesOnly,
	loadChildren,
	nodes,
	onCheckedChange,
	onExpandedChange,
	onValueChange,
	selectable = false,
	source = nodes,
	startAt,
	value,
}: UseTreeOptions) => {
	const [open, setOpen] = useControllableState({
		defaultValue: defaultExpanded,
		onChange: onExpandedChange,
		value: expanded,
	});
	const [selected, setSelected] = useControllableState({
		defaultValue,
		value,
		onChange: (id) => {
			if (id !== null) onValueChange?.(id);
		},
	});
	const [checkedIds, setChecked] = useControllableState({
		defaultValue: defaultChecked,
		onChange: onCheckedChange,
		value: checked,
	});
	const [loaded, setLoaded] = useState<
		ReadonlyMap<string, readonly TreeNode[]>
	>(new Map());
	const [failed, setFailed] = useState<ReadonlySet<string>>(new Set());
	const [focused, setFocused] = useFocusedNode(startAt);
	// the row the focus goes to while it is not in the page (a long tree draws a part of itself)
	const [wanted, setWanted] = useState<string>();
	const inFlight = useRef(new Map<string, AbortController>());
	const typed = useRef({ at: 0, text: '' });
	// the element of each row, by its key: one map for the life of the tree, written by the rows
	const [items] = useState(() => new Map<string, HTMLElement>());

	// What follows walks the tree, and is worked out again only when what it reads
	// changes (the nodes, those loaded, the open ones, the checked ones), never for a
	// move of the focus: the React Compiler keeps it by what it is made of. It stops
	// doing so, with no warning, if one of these values is used by a function called
	// while drawing after a hook (a `.map(() => places.get(…))` in what the hook
	// returns did it): read them here, above the effects, or in the handlers.
	const childrenOf: ChildrenOf = (node) =>
		node.children ?? loaded.get(node.id);
	const openIds = new Set(open);
	const visible = visibleNodes(nodes, openIds, childrenOf);
	const byId = new Map(visible.map((entry) => [entry.node.id, entry]));
	// the state of every box in one pass, not a walk of each subtree for every node
	const states = checkable
		? checkStates(source, new Set(checkedIds), childrenOf)
		: undefined;

	const opens = (node: TreeNode) =>
		isParent(node, childrenOf, Boolean(loadChildren));
	const isLoading = (node: TreeNode) =>
		Boolean(loadChildren) &&
		openIds.has(node.id) &&
		Boolean(node.hasChildren) &&
		!node.children &&
		!loaded.has(node.id) &&
		!failed.has(node.id);
	const hasFailed = (node: TreeNode) =>
		openIds.has(node.id) && failed.has(node.id);
	const pending = visible
		.map((entry) => entry.node)
		.filter((node) => isLoading(node));

	// the rows in sight in the order of the page (a node, then the row that loads it again)
	const rows = visible.flatMap((entry): TreeRow[] => {
		const row = { entry, isRetry: false, key: entry.node.id };

		return hasFailed(entry.node)
			? [row, { entry, isRetry: true, key: retryKey(entry.node.id) }]
			: [row];
	});
	const places = new Map(rows.map((row, index) => [row.key, index]));
	// the Tab stop: the node last focused while in sight, else the selected one, else the first
	let tabStop = visible[0]?.node.id;

	if (focused !== undefined && places.has(focused)) tabStop = focused;
	else if (selected !== null && places.has(selected)) tabStop = selected;

	// the rows a long tree keeps in the page: its Tab stop, and the row the focus goes to
	const pinned = [
		tabStop === undefined ? undefined : places.get(tabStop),
		wanted === undefined ? undefined : places.get(wanted),
	];

	const loadedInto = useEffectEvent(
		(node: TreeNode, children: readonly TreeNode[]) => {
			const next = new Map(loaded).set(node.id, children);

			setLoaded(next);

			// a checked node brings what it holds checked
			if (checkable && checkedIds.includes(node.id))
				setChecked(
					toggleChecked(
						source,
						checkedIds,
						node,
						true,
						(parent) => parent.children ?? next.get(parent.id),
					),
				);
		},
	);
	const failedOn = useEffectEvent((id: string) => {
		setFailed((current) => new Set(current).add(id));
	});

	// the children of an open node not loaded yet: one request each, stopped if the tree goes
	useEffect(() => {
		if (!loadChildren) return;

		const load = async (node: TreeNode, controller: AbortController) => {
			try {
				const children = await loadChildren(node, controller.signal);

				if (controller.signal.aborted) return;

				inFlight.current.delete(node.id);
				loadedInto(node, children);
			} catch {
				if (controller.signal.aborted) return;

				inFlight.current.delete(node.id);
				failedOn(node.id);
			}
		};

		for (const node of pending) {
			if (inFlight.current.has(node.id)) continue;

			const controller = new AbortController();

			inFlight.current.set(node.id, controller);
			void load(node, controller);
		}
	});

	useEffect(() => {
		const requests = inFlight.current;

		return () => {
			for (const controller of requests.values()) controller.abort();
			requests.clear();
		};
	}, []);

	/** Moves the focus to a row; one that is not in the page is drawn first, and then takes it. */
	const focusItem = (key: string | undefined) => {
		if (key === undefined) return;

		const item = items.get(key);

		if (item) item.focus();
		else setWanted(key);
	};

	// the row the focus was sent to is in the page now
	useLayoutEffect(() => {
		if (wanted !== undefined) items.get(wanted)?.focus();
	}, [items, wanted]);

	const setOpenNode = (node: TreeNode, isOpen: boolean) => {
		if (isOpen === openIds.has(node.id)) return;

		if (isOpen) {
			setOpen([...open, node.id]);
		} else {
			setOpen(open.filter((id) => id !== node.id));
			// closed after a failure: opening it again tries again
			if (failed.has(node.id)) {
				const next = new Set(failed);

				next.delete(node.id);
				setFailed(next);
			}
		}
	};

	const toggle = (node: TreeNode) => {
		setOpenNode(node, !openIds.has(node.id));
	};

	const retry = (node: TreeNode) => {
		const next = new Set(failed);

		next.delete(node.id);
		setFailed(next);
		setFocused(node.id);
		focusItem(node.id);
	};

	/** What a press, Enter or Space does to a node: check it, select it, or open it. */
	const activate = (node: TreeNode) => {
		if (checkable) {
			if (node.disabled) return;

			setChecked(
				toggleChecked(
					source,
					checkedIds,
					node,
					!isAllChecked(node, new Set(checkedIds), childrenOf),
					childrenOf,
				),
			);
		} else if (selectable && !(leavesOnly && opens(node))) {
			if (!node.disabled) setSelected(node.id);
		} else if (opens(node)) {
			toggle(node);
		}
	};

	/** The row an event of the tree comes from, the innermost one: its element, key and node. */
	const rowOf = (
		event: KeyboardEvent<HTMLElement> | MouseEvent<HTMLElement>,
	) => {
		const item = (event.target as HTMLElement).closest<HTMLElement>(ITEM);

		if (!item || !event.currentTarget.contains(item)) return;

		const key = keyOf(item);
		const isRetry = item.dataset.retry !== undefined;
		const entry = byId.get(item.dataset.retry ?? item.dataset.node ?? '');

		return key === undefined || !entry
			? undefined
			: { entry, isRetry, key };
	};

	/**
	 * A press on a row (heard by the tree for all of them): on a node its chevron opens
	 * it and the rest activates it; on the row that failed, it loads again. The press
	 * stays in the tree.
	 */
	const handleClick = (event: MouseEvent<HTMLElement>) => {
		const row = rowOf(event);

		if (!row) return;

		event.stopPropagation();

		if (row.isRetry) retry(row.entry.node);
		else if ((event.target as HTMLElement).closest('[data-toggle]'))
			toggle(row.entry.node);
		else activate(row.entry.node);
	};

	/** The next node in sight whose label starts with what was typed, from the focused one. */
	const typeAhead = (letter: string, from: string) => {
		const now = Date.now();
		const start = visible.findIndex(({ node }) => node.id === from);
		const search = (text: string) => {
			typed.current = { at: now, text };

			// one letter looks from the next node; a word goes on from the one it is on
			const offset = text.length === 1 ? 1 : 0;

			return [
				...visible.slice(start + offset),
				...visible.slice(0, start + offset),
			].find(({ node }) => fold(node.label).startsWith(text));
		};
		const isWord = now - typed.current.at <= TYPEAHEAD_PAUSE;

		// a word that leads nowhere starts again from its last letter
		return (
			(isWord ? search(typed.current.text + fold(letter)) : undefined) ??
			search(fold(letter))
		);
	};

	/** The keys of a node that is a parent: → opens or goes in, ← closes or goes up. */
	const moveAcross = (key: string, entry: VisibleNode) => {
		const { node } = entry;
		const isOpen = openIds.has(node.id);
		const parent = opens(node);

		if (key === 'ArrowRight') {
			if (!parent) return;
			if (!isOpen) return setOpenNode(node, true);

			// the first node of its group (or the row that offers to load it again); none while it loads
			const next = rows[(places.get(node.id) ?? -2) + 1];

			if (next && (next.isRetry || next.entry.parentId === node.id))
				focusItem(next.key);

			return;
		}

		if (parent && isOpen) return setOpenNode(node, false);
		if (entry.parentId !== undefined) focusItem(entry.parentId);
	};

	/** `*`: every sibling of a node that opens, opened. */
	const openSiblings = (entry: VisibleNode) => {
		const siblings = visible
			.filter(
				(other) =>
					other.parentId === entry.parentId &&
					opens(other.node) &&
					!openIds.has(other.node.id),
			)
			.map((other) => other.node.id);

		setOpen([...open, ...siblings]);
	};

	/** ↑ ↓ Home End: along what is in sight, in the order of the page (no walk of the page). */
	const moveAlong = (key: string, from: string) => {
		const index = places.get(from) ?? -1;
		const moves: Record<string, TreeRow | undefined> = {
			ArrowDown: rows[index + 1],
			ArrowUp: rows[index - 1],
			End: rows.at(-1),
			Home: rows[0],
		};

		if (!(key in moves)) return false;

		focusItem(moves[key]?.key);

		return true;
	};

	/** The keys of the row that loads again: Enter or Space loads, ← goes back to its node. */
	const keyOnRetry = (key: string, node: TreeNode) => {
		if (key === 'Enter' || key === ' ') retry(node);
		else if (key === 'ArrowLeft') focusItem(node.id);
		else return key === 'ArrowRight';

		return true;
	};

	/** The keys of a node: → ←, Enter or Space, `*`, and a letter that searches. */
	const keyOnNode = (
		event: KeyboardEvent<HTMLElement>,
		entry: VisibleNode,
	) => {
		const { key } = event;

		switch (key) {
			case 'ArrowLeft':
			case 'ArrowRight': {
				moveAcross(key, entry);
				break;
			}
			case 'Enter':
			case ' ': {
				activate(entry.node);
				break;
			}
			case '*': {
				openSiblings(entry);
				break;
			}
			default: {
				const isLetter =
					key.length === 1 &&
					!event.ctrlKey &&
					!event.metaKey &&
					!event.altKey;
				const found = isLetter
					? typeAhead(key, entry.node.id)
					: undefined;

				if (found) focusItem(found.node.id);

				return false;
			}
		}

		return true;
	};

	/**
	 * The keys of the tree pattern on a node, or on the row that loads its children
	 * again, heard by the tree for all of them: the row with the focus keeps them.
	 */
	const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
		const row = rowOf(event);

		if (!row) return;

		event.stopPropagation();

		const { entry, isRetry, key } = row;
		const isHandled =
			moveAlong(event.key, key) ||
			(isRetry
				? keyOnRetry(event.key, entry.node)
				: keyOnNode(event, entry));

		if (isHandled) event.preventDefault();
	};

	/** The focus moved within the tree: the node it is on is the Tab stop. */
	const handleFocus = (event: FocusEvent<HTMLElement>) => {
		const { node, retry: retryOf } = (event.target as HTMLElement).dataset;

		if (retryOf !== undefined) setFocused(retryKey(retryOf));
		else if (node !== undefined) setFocused(node);

		setWanted(undefined);
	};

	/** What a node says of itself: whether it opens and is open, loads, is checked or selected. */
	const stateOf = (node: TreeNode) => {
		const expandedState = opens(node) ? openIds.has(node.id) : undefined;

		return {
			checked: states?.get(node.id),
			expanded: expandedState,
			isLoading: isLoading(node),
			// a parent that cannot be selected does not say it is not
			selected:
				selectable &&
				!checkable &&
				(selected === node.id || !leavesOnly || !opens(node))
					? selected === node.id
					: undefined,
		};
	};

	return {
		handleClick,
		handleFocus,
		handleKeyDown,
		items,
		pinned,
		rows,
		stateOf,
		tabStop,
	};
};

export interface UseTreeOptions {
	/** The roots. */
	nodes: readonly TreeNode[];
	/** Each node has a box: checking a parent checks all it holds. */
	checkable?: boolean;
	/** The checked nodes, parents included. Makes it controlled. */
	checked?: readonly string[];
	defaultChecked?: readonly string[];
	defaultExpanded?: readonly string[];
	defaultValue?: string | null;
	/** The open nodes. Makes it controlled. */
	expanded?: readonly string[];
	/** With `selectable`, only a node with nothing under it: a press on a parent opens it. */
	leavesOnly?: boolean;
	/** One node can be selected. */
	selectable?: boolean;
	/** The whole tree, when `nodes` is what a search left of it: the boxes go by it. */
	source?: readonly TreeNode[];
	/** The node the Tab stop goes to, each time it is another one. */
	startAt?: string;
	/** The selected node. Makes it controlled. */
	value?: string | null;
	/** Brings the children of a node with `hasChildren`, the first time it opens. */
	loadChildren?: (
		node: TreeNode,
		signal: AbortSignal,
	) => Promise<readonly TreeNode[]>;
	onCheckedChange?: (checked: readonly string[]) => void;
	onExpandedChange?: (expanded: readonly string[]) => void;
	onValueChange?: (id: string) => void;
}
