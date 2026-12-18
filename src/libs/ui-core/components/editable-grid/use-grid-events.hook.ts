import {
	type ClipboardEvent,
	type FocusEvent,
	type FormEvent,
	type KeyboardEvent,
	type MouseEvent,
	type RefObject,
	useEffect,
	useRef,
} from 'react';
import { type GridStore } from './editable-grid.store.ts';
import { createAutoScroll } from './grid-autoscroll.ts';
import { isBlock } from './grid-clipboard.model.ts';
import { type GridCommands } from './grid-commands.ts';
import { type GridCell, isInRange, isSameCell } from './grid-range.model.ts';
import { type GridMenuControl } from './use-grid-menu.hook.ts';
import { type GridSuggestions } from './use-grid-suggestions.hook.ts';

type Control = HTMLInputElement | HTMLSelectElement;

/**
 * The element of the grid an event came from. An option is in the open list of a
 * select (where the kit draws it, the list is inside the select): its keys and
 * presses are the list's, not the grid's.
 */
const gridTarget = (target: EventTarget | null) =>
	target instanceof Element && !target.closest('option, optgroup')
		? target
		: null;

/** The cell (its input or its select) an event came from, if any. */
const controlOf = (target: EventTarget | null) =>
	gridTarget(target)?.closest<Control>('[data-column]') ?? null;

const rowOf = (target: EventTarget | null) =>
	gridTarget(target)?.closest<HTMLElement>('tr[data-index]') ?? null;

/** A key of a cell, and where the cell is. */
interface KeyContext {
	at: GridCell;
	control: Control;
	event: KeyboardEvent;
	key: string;
}

const ARROWS: Record<string, readonly [row: number, col: number]> = {
	ArrowDown: [1, 0],
	ArrowLeft: [0, -1],
	ArrowRight: [0, 1],
	ArrowUp: [-1, 0],
};

/** Whether the text of a cell is all marked (or it has none): the next Ctrl+A takes every cell. */
const isAllMarked = (control: Control) =>
	!(control instanceof HTMLInputElement) ||
	!control.value ||
	(control.selectionStart === 0 &&
		control.selectionEnd === control.value.length);

/**
 * The events of the body and the head of the grid, heard once for all its cells (each
 * says its row and its column): the focus and the mouse select, the keys move, select
 * and edit as in a spreadsheet, and the clipboard takes and gives cells.
 *
 * @param options - the state of the grid, its frame, and what asks, opens the menu and suggests
 *
 * @returns the handlers of the body, of the head and of the toolbar
 */
export const useGridEvents = ({
	commands,
	frame,
	menu,
	store,
	suggestions,
}: {
	commands: GridCommands;
	frame: RefObject<HTMLElement | null>;
	menu: GridMenuControl;
	store: GridStore;
	suggestions: GridSuggestions;
}) => {
	// the cell a drag of the mouse started from, while its button is down
	const dragging = useRef<GridCell | null>(null);
	const stopDrag = useRef<(() => void) | null>(null);

	useEffect(
		() => () => {
			stopDrag.current?.();
		},
		[],
	);

	const cellOf = (control: Control): GridCell => ({
		col: store.keys().indexOf(control.dataset.column ?? ''),
		row: Number(control.dataset.row),
	});

	const last = () => store.keys().length - 1;

	const isRowSelected = (row: number) => {
		const range = store.range();

		return range !== undefined && row >= range.top && row <= range.bottom;
	};

	/** The drag reached a cell: the selection goes from where it started to it. */
	const dragTo = (at: GridCell) => {
		const from = dragging.current;

		if (!from || isSameCell(at, store.selection()?.focus)) return;

		store.select(from, at);

		// cells are selected now, not the characters the drag marked in the first one
		const active = document.activeElement;

		if (store.isMulti() && active instanceof HTMLInputElement)
			active.setSelectionRange(active.value.length, active.value.length);
	};

	/** While the button is down, the grid scrolls when the pointer nears its edge. */
	const startDrag = (at: GridCell) => {
		const box = frame.current;

		stopDrag.current?.();
		dragging.current = at;

		if (!box) return;

		const scroller = createAutoScroll(box, {
			inset: () => box.querySelector('thead')?.offsetHeight ?? 0,
			onStep: (x, y) => {
				const control = controlOf(document.elementFromPoint(x, y));
				const row = rowOf(document.elementFromPoint(x, y));

				if (control) dragTo(cellOf(control));
				else if (row && dragging.current)
					dragTo({
						col: store.selection()?.focus.col ?? at.col,
						row: Number(row.dataset.index),
					});
			},
		});

		const handleMove = (event: globalThis.MouseEvent) => {
			scroller.update(event.clientX, event.clientY);
		};

		const stop = () => {
			dragging.current = null;
			stopDrag.current = null;
			scroller.stop();
			document.removeEventListener('mousemove', handleMove);
			document.removeEventListener('mouseup', stop);
		};

		stopDrag.current = stop;
		document.addEventListener('mousemove', handleMove);
		document.addEventListener('mouseup', stop);
	};

	// SECTION: keys

	const openMenuKey = ({ at, control, event }: KeyContext) => {
		if (
			event.key !== 'ContextMenu' &&
			!(event.shiftKey && event.key === 'F10')
		)
			return false;

		event.preventDefault();

		if (!isInRange(store.range(), at.row, at.col)) store.select(at);

		menu.open(true, control);

		return true;
	};

	const shortcutKey = ({ control, event }: KeyContext) => {
		if (!(event.ctrlKey || event.metaKey) || event.altKey) return false;

		const letter = event.key.toLowerCase();

		if (letter === 'd') {
			event.preventDefault();
			store.fillDown();

			return true;
		}

		if (letter === 'z' || letter === 'y') {
			// a text still being typed in the cell: the input undoes its own characters
			if (store.isEditing() && !store.isMulti()) return true;

			event.preventDefault();

			if (letter === 'y' || event.shiftKey) store.redo();
			else store.undo();

			return true;
		}

		if (letter !== 'a') return false;

		// the first Ctrl+A marks the text of the cell; once marked (or empty), every cell
		if (!isAllMarked(control) && !store.isMulti()) return true;

		event.preventDefault();
		store.select(
			{ col: 0, row: 0 },
			{ col: last(), row: store.count() - 1 },
		);

		return true;
	};

	/** Shift and an arrow: the selection grows from its anchor. */
	const extendKey = ({ control, event }: KeyContext) => {
		const selection = store.selection();
		const step = ARROWS[event.key] as (typeof ARROWS)[string] | undefined;

		if (!event.shiftKey || event.ctrlKey || event.metaKey) return false;
		if (!selection || !step) return false;

		// ← and → mark the characters of a text first: cells only from its start or its end
		if (
			step[1] !== 0 &&
			control instanceof HTMLInputElement &&
			control.value &&
			!store.isMulti()
		) {
			const edge = step[1] < 0 ? 0 : control.value.length;

			if (
				control.selectionStart !== control.selectionEnd ||
				control.selectionStart !== edge
			)
				return false;
		}

		event.preventDefault();
		store.select(selection.anchor, {
			col: selection.focus.col + step[1],
			row: selection.focus.row + step[0],
		});
		store.reveal();

		return true;
	};

	/** Over several cells: Escape goes back to the active one, Supr empties them. */
	const rangeKey = ({ event }: KeyContext) => {
		const selection = store.selection();
		const range = store.range();

		if (!store.isMulti() || !selection || !range) return false;

		if (event.key === 'Escape') {
			event.preventDefault();
			store.select(selection.anchor);

			return true;
		}

		if (event.key !== 'Delete' && event.key !== 'Backspace') return false;

		event.preventDefault();
		store.setCells(range, '');

		return true;
	};

	/** Enter and the arrows move as in a spreadsheet; past the last row, one more comes. */
	const moveKey = ({ at, control, event, key }: KeyContext) => {
		const isDown = event.key === 'Enter' || event.key === 'ArrowDown';

		if (!isDown && event.key !== 'ArrowUp') return false;

		// the arrows of a select choose its option
		if (control instanceof HTMLSelectElement && event.key !== 'Enter')
			return false;

		event.preventDefault();
		store.commit(at.row, key, true);

		const next = at.row + (isDown ? 1 : -1);

		if (next < 0) return true;
		if (next >= store.count()) store.addRows(1);

		if (next < store.count()) {
			store.select({ col: at.col, row: next });
			store.refocus();
		}

		return true;
	};

	const KEYS = [openMenuKey, shortcutKey, extendKey, rangeKey, moveKey];

	// SECTION: the clipboard

	/**
	 * What Ctrl+C and Ctrl+X take from the grid: the selected cells, or a whole cell
	 * when none of its text is marked; nothing when the browser takes the characters
	 * marked in the cell.
	 */
	const copiedText = (target: EventTarget) => {
		const range = store.range();
		const isText =
			!store.isMulti() &&
			target instanceof HTMLInputElement &&
			target.selectionStart !== target.selectionEnd;

		return range && !isText ? store.textOf(range) : undefined;
	};

	return {
		body: {
			// The focus left a cell: what was typed in it is confirmed
			onBlur: (event: FocusEvent) => {
				const control = controlOf(event.target);

				if (!control) return;

				suggestions.handleBlur(control);

				if (control instanceof HTMLInputElement) {
					const at = cellOf(control);

					store.commit(at.row, control.dataset.column ?? '');
				}
			},
			onClick: (event: MouseEvent) => {
				const row = rowOf(event.target);
				const isRemove =
					event.target instanceof Element &&
					event.target.closest('[data-remove]') !== null;

				if (!row || !isRemove) return;

				const index = Number(row.dataset.index);

				void commands.removeRows(index, index);
			},
			onContextMenu: (event: MouseEvent) => {
				const row = rowOf(event.target);

				if (!row) return;

				event.preventDefault();

				const index = Number(row.dataset.index);
				const control = controlOf(event.target);

				if (control) {
					const at = cellOf(control);

					if (!isInRange(store.range(), at.row, at.col))
						store.select(at);
				} else if (!isRowSelected(index))
					store.select(
						{ col: 0, row: index },
						{ col: last(), row: index },
					);

				menu.open(control !== null, {
					x: event.clientX,
					y: event.clientY,
				});
			},
			// Ctrl+C and Ctrl+X: the clipboard of the event takes them, with no permission to ask for
			onCopy: (event: ClipboardEvent) => {
				const text = copiedText(event.target);

				if (text === undefined) return;

				event.preventDefault();
				event.clipboardData.setData('text/plain', text);
			},
			onCut: (event: ClipboardEvent) => {
				const text = copiedText(event.target);
				const range = store.range();

				if (text === undefined || !range) return;

				event.preventDefault();
				event.clipboardData.setData('text/plain', text);
				store.setCells(range, '');
			},
			// A cell that takes the focus (a click, Tab, the arrows) is the selection; the active
			// cell taking it back (after a menu, an action) keeps it
			onFocus: (event: FocusEvent) => {
				const control = controlOf(event.target);

				if (!control) return;

				const at = cellOf(control);

				if (!isSameCell(at, store.selection()?.anchor))
					store.select(at);
			},
			onInput: (event: FormEvent) => {
				const control = controlOf(event.target);
				const anchor = store.selection()?.anchor;

				// typing goes to the active cell: the selection is that cell again
				if (store.isMulti() && anchor) store.select(anchor);

				if (!(control instanceof HTMLInputElement)) return;

				const column = store
					.columns()
					.find(({ key }) => key === control.dataset.column);

				if (column?.suggest)
					suggestions.schedule(
						control,
						Number(control.dataset.row),
						column,
					);
			},
			onKeyDown: (event: KeyboardEvent) => {
				const control = controlOf(event.target);

				if (!control || suggestions.handleKey(event)) return;

				const context: KeyContext = {
					at: cellOf(control),
					control,
					event,
					key: control.dataset.column ?? '',
				};

				KEYS.some((handle) => handle(context));
			},
			onMouseDown: (event: MouseEvent) => {
				const row = rowOf(event.target);

				if (!row) return;

				const index = Number(row.dataset.index);
				const control = controlOf(event.target);
				const selection = store.selection();

				if (event.button === 2) {
					// a right click inside the selection keeps it (its menu acts on it): the focus stays
					const isInside = control
						? isInRange(store.range(), index, cellOf(control).col)
						: isRowSelected(index);

					if (isInside) event.preventDefault();

					return;
				}

				if (event.button !== 0) return;

				const isNumber =
					event.target instanceof Element &&
					event.target.closest('[data-number]') !== null;

				if (isNumber) {
					// the number of a row selects the row; with Shift, the rows from the selected one
					event.preventDefault();
					store.select(
						{
							col: 0,
							row:
								event.shiftKey && selection
									? selection.anchor.row
									: index,
						},
						{ col: last(), row: index },
					);
					store.refocus();

					return;
				}

				if (!control) return;

				const at = cellOf(control);

				if (event.shiftKey && selection) {
					event.preventDefault();
					store.select(selection.anchor, at);

					return;
				}

				store.select(at);
				startDrag(at);
			},
			// A drag over the cells selects them; a button no longer pressed ends it
			onMouseOver: (event: MouseEvent) => {
				if (!dragging.current) return;

				if (!(event.buttons & 1)) {
					stopDrag.current?.();

					return;
				}

				const control = controlOf(event.target);

				if (control) dragTo(cellOf(control));
			},
			onPaste: (event: ClipboardEvent) => {
				const control = controlOf(event.target);

				if (!control) return;

				const at = cellOf(control);
				const text = event.clipboardData.getData('text/plain');
				const isOver =
					store.isMulti() && isInRange(store.range(), at.row, at.col);

				// a single value in one cell: the browser pastes it
				if (!isBlock(text) && !isOver) return;

				event.preventDefault();

				if (isOver) store.putText(text);
				else store.pasteBlock(text, at.row, at.col);
			},
		},
		head: {
			// The title of a column selects it in every row (Shift: from the selected one); the #
			// selects every cell
			onMouseDown: (event: MouseEvent) => {
				const head =
					event.target instanceof Element
						? event.target.closest<HTMLElement>('th')
						: null;

				if (event.button !== 0 || !head) return;

				const bottom = store.count() - 1;
				const col = store.keys().indexOf(head.dataset.column ?? '');
				const anchor = store.selection()?.anchor;

				if (head.dataset.number !== undefined) {
					event.preventDefault();
					store.select(
						{ col: 0, row: 0 },
						{ col: last(), row: bottom },
					);
					store.refocus(true);

					return;
				}

				if (col < 0) return;

				event.preventDefault();
				store.select(
					{
						col: event.shiftKey && anchor ? anchor.col : col,
						row: 0,
					},
					{ col, row: bottom },
				);
				store.refocus(true);
			},
		},
	};
};
