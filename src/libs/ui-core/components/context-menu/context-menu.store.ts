import { type ReactNode } from 'react';
import { type IconName } from '../../icon/icon.registry.ts';
import { type PopupAnchor } from '../../internal/popup/Popup.tsx';

/** An action of a context menu. */
export interface ContextMenuAction {
	id: string;
	label: string;
	/** A check mark at its start: it is a choice that is on (`false`: one that is off). */
	checked?: boolean;
	disabled?: boolean;
	/** Its shortcut, at its end. */
	hint?: string;
	icon?: IconName;
	/** Drawn in place of the icon: a swatch of color, a small picture. */
	leading?: ReactNode;
	/** `danger`: an action that ends or removes something. */
	tone?: 'danger' | 'default';
	type?: 'item';
	onSelect?: () => void;
}

/**
 * A row of small choices under a label: colours, icons. Each shows its `leading` or its
 * icon alone; its label names it for a screen reader and on hover.
 */
export interface ContextMenuRow {
	items: ContextMenuAction[];
	label: string;
	type: 'row';
}

/** What a context menu holds: actions, lines between them, and named groups of actions. */
export type ContextMenuItem =
	| ContextMenuAction
	| ContextMenuRow
	| { items: ContextMenuItem[]; label: string; type: 'group' }
	| { type: 'separator' };

/** Where a context menu opens: the pointer of an event, or the element a key opened it from. */
export type ContextMenuAt =
	Element | { clientX: number; clientY: number; preventDefault?: () => void };

export interface ContextMenuOptions {
	/** The name of the menu, for who does not see it. */
	label?: string;
}

/** A context menu on screen. */
export interface OpenContextMenu {
	/** One per opening: a menu opened again is a new one. */
	id: number;
	anchor: { current: PopupAnchor };
	/** What had the focus when it opened, and gets it back when it closes. */
	back: Element | null;
	/** Opened at the pointer, not under an element. */
	isPoint: boolean;
	items: readonly ContextMenuItem[];
	label: string | undefined;
}

const listeners = new Set<() => void>();
let current: OpenContextMenu | null = null;
let lastId = 0;

const emit = (next: OpenContextMenu | null) => {
	current = next;

	for (const listener of listeners) listener();
};

/**
 * Opens the menu of a right click, as the grid draws its own: at the pointer, or
 * under an element when a key asked for it. Callable from any handler: the
 * ContextMenuHost of UiProvider shows it. The menu of the browser is prevented; a
 * list with nothing in it opens nothing (and leaves the menu of the browser).
 *
 * @example
 * ```tsx
 * <li onContextMenu={(event) => showContextMenu(event, [
 *   { id: 'rename', icon: 'edit', label: 'Rename', hint: 'F2', onSelect: rename },
 *   { type: 'separator' },
 *   { id: 'close', icon: 'close', label: 'Close', tone: 'danger', onSelect: close },
 * ])} />
 * ```
 *
 * @param at - the event of the right click, or the element the menu hangs from
 * @param items - its actions, lines and groups
 * @param options - its name
 */
export const showContextMenu = (
	at: ContextMenuAt,
	items: readonly ContextMenuItem[],
	options: ContextMenuOptions = {},
) => {
	if (items.length === 0) return;

	const isPoint = !(at instanceof Element);
	let anchor: PopupAnchor = at as Element;

	if (!(at instanceof Element)) {
		at.preventDefault?.();

		// a point is an anchor of no size: the popup places itself as for an element
		const point = new DOMRect(at.clientX, at.clientY, 0, 0);

		anchor = { getBoundingClientRect: () => point };
	}

	emit({
		id: ++lastId,
		anchor: { current: anchor },
		// opened over another menu, the focus goes back to what had it before the first
		back: current ? current.back : document.activeElement,
		isPoint,
		items,
		label: options.label,
	});
};

/**
 * Closes the context menu, if one is open. The focus stays where it is.
 */
export const closeContextMenu = () => {
	if (current) emit(null);
};

/** The store ContextMenuHost reads: the menu on screen, or none. */
export const contextMenuStore = {
	getSnapshot: () => current,
	subscribe: (listener: () => void) => {
		listeners.add(listener);

		return () => {
			listeners.delete(listener);
		};
	},
};
