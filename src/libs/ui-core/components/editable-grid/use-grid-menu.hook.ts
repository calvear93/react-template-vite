import { type RefObject, useState } from 'react';
import { type IconName } from '../../icon/icon.registry.ts';
import { type PopupAnchor } from '../../internal/popup/Popup.tsx';
import { type EditableGridTexts } from './editable-grid.labels.ts';
import { type GridStore } from './editable-grid.store.ts';
import { type GridCommands } from './grid-commands.ts';
import { type GridRange } from './grid-range.model.ts';

/** An action of the menu of the grid. */
export interface GridMenuItem {
	icon: IconName;
	label: string;
	disabled?: boolean;
	/** Its shortcut, at its end. */
	hint?: string;
	tone?: 'danger';
	onSelect: () => void;
}

/** The menu of a right click, open: where, its name and its actions (`null`: a line between groups). */
export interface GridMenu {
	anchor: RefObject<PopupAnchor | null>;
	/** What had the focus when it opened, and gets it back when it closes. */
	back: Element | null;
	entries: readonly (GridMenuItem | null)[];
	/** Opened at the pointer, not under a cell. */
	isPoint: boolean;
	label: string;
}

/** Whether the page runs on a Mac: its shortcuts are drawn with ⌘. */
const isMac = () =>
	/Mac|iPad|iPhone/u.test(globalThis.navigator?.userAgent ?? '');

/** The shortcut of a key with the modifier of the platform (Ctrl+C, ⌘C). */
const shortcut = (key: string) => (isMac() ? `⌘${key}` : `Ctrl+${key}`);

/** The actions on the cells of the selection: the clipboard first, as any menu of cells. */
const clipboardEntries = (
	{ commands, store, texts }: MenuOptions,
	range: GridRange,
	hasValue: boolean,
): (GridMenuItem | null)[] => [
	{
		disabled: !hasValue,
		hint: shortcut('X'),
		icon: 'scissors',
		label: texts.cut,
		onSelect: () => {
			void commands.cut(range);
		},
	},
	{
		disabled: !hasValue,
		hint: shortcut('C'),
		icon: 'copy',
		label: texts.copy,
		onSelect: () => {
			void commands.copyText(store.textOf(range));
		},
	},
	{
		hint: shortcut('V'),
		icon: 'clipboard',
		label: texts.paste,
		onSelect: () => {
			void commands.pasteFromClipboard();
		},
	},
	null,
];

/**
 * The actions of the menu for the selection. From a cell, the actions on its cells
 * come first; the actions on rows take the rows it spans.
 */
const entriesOf = (
	options: MenuOptions,
	range: GridRange,
	isCell: boolean,
): (GridMenuItem | null)[] => {
	const { commands, store, texts } = options;
	const rows = range.bottom - range.top + 1;
	const cells = rows * (range.right - range.left + 1);
	const { filledRows, hasValue } = store.rangeInfo(range);
	const hasRoom = store.room() > 0;
	const whole: GridRange = {
		...range,
		left: 0,
		right: store.keys().length - 1,
	};
	const cellEntries: (GridMenuItem | null)[] = isCell
		? clipboardEntries(options, range, hasValue)
		: [];
	const fill: GridMenuItem[] = isCell
		? [
				{
					hint: shortcut('D'),
					icon: 'arrow-down-to-line',
					label: texts.fillDown,
					disabled:
						rows === 1 &&
						(!hasValue ||
							store.fillTargets(range.top).length === 0),
					onSelect: () => {
						store.fillDown();
					},
				},
			]
		: [];
	const clear: GridMenuItem[] = isCell
		? [
				{
					disabled: !hasValue,
					hint: cells > 1 ? texts.deleteKey : undefined,
					icon: 'eraser',
					label: texts.clearCells(cells),
					onSelect: () => {
						store.setCells(range, '');
					},
				},
			]
		: [];

	return [
		{
			disabled: !store.canUndo(),
			hint: shortcut('Z'),
			icon: 'arrow-left',
			label: texts.undo,
			onSelect: () => {
				store.undo();
			},
		},
		{
			disabled: !store.canRedo(),
			hint: shortcut('Y'),
			icon: 'arrow-right',
			label: texts.redo,
			onSelect: () => {
				store.redo();
			},
		},
		null,
		...cellEntries,
		{
			disabled: !hasRoom,
			icon: 'arrow-up',
			label: texts.insertAbove(rows),
			onSelect: () => {
				store.insertRows(range.top, rows);
			},
		},
		{
			disabled: !hasRoom,
			icon: 'arrow-down',
			label: texts.insertBelow(rows),
			onSelect: () => {
				store.insertRows(range.bottom + 1, rows);
			},
		},
		{
			disabled: filledRows === 0 || !hasRoom,
			icon: 'plus',
			label: texts.duplicate(rows),
			onSelect: () => {
				store.duplicateRows(range.top, range.bottom);
			},
		},
		...fill,
		null,
		...clear,
		{
			disabled: filledRows === 0,
			icon: 'eraser',
			label: texts.clearRows(rows),
			onSelect: () => {
				store.clearRows(range.top, range.bottom);
			},
		},
		{
			disabled: filledRows === 0,
			icon: 'copy',
			label: texts.copyRows(rows),
			onSelect: () => {
				void commands.copyText(store.textOf(whole));
			},
		},
		null,
		{
			icon: 'trash',
			label: texts.removeRows(rows),
			tone: 'danger',
			onSelect: () => {
				void commands.removeRows(range.top, range.bottom);
			},
		},
	];
};

interface MenuOptions {
	commands: GridCommands;
	store: GridStore;
	texts: EditableGridTexts;
}

/**
 * The menu of the grid (a right click, the Menu key, Shift+F10): its actions are
 * worked out for the selection of the moment it opens.
 *
 * @param options - the state of the grid, its commands and its texts
 *
 * @returns the menu while it is open, and how to open and close it
 */
export const useGridMenu = (options: MenuOptions) => {
	const [menu, setMenu] = useState<GridMenu | null>(null);

	return {
		menu,
		/**
		 * Closes the menu.
		 *
		 * @param refocus - whether what had the focus gets it back
		 */
		close: (refocus = false) => {
			setMenu(null);

			if (
				refocus &&
				menu?.back instanceof HTMLElement &&
				menu.back.isConnected
			)
				menu.back.focus();
		},
		/**
		 * Opens the menu of the selection.
		 *
		 * @param isCell - opened from a cell: the actions on its cells come first
		 * @param at - the point of the pointer, or the cell a key opened it from
		 */
		open: (isCell: boolean, at: Element | { x: number; y: number }) => {
			const range = options.store.range();

			if (!range) return;

			const { texts } = options;
			const isPoint = !(at instanceof Element);

			setMenu({
				back: document.activeElement,
				entries: entriesOf(options, range, isCell),
				isPoint,
				// a point is an anchor of no size: the popup places itself as for an element
				anchor: {
					current: isPoint
						? {
								getBoundingClientRect: () =>
									new DOMRect(at.x, at.y, 0, 0),
							}
						: at,
				},
				label:
					range.top === range.bottom
						? texts.menu(range.top + 1)
						: texts.menuRows(range.top + 1, range.bottom + 1),
			});
		},
	};
};

export type GridMenuControl = ReturnType<typeof useGridMenu>;
