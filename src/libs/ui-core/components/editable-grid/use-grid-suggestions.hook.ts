import {
	type KeyboardEvent,
	type RefObject,
	useEffect,
	useRef,
	useState,
	useSyncExternalStore,
} from 'react';
import { type EditableGridTexts } from './editable-grid.labels.ts';
import {
	type EditableGridSuggestion,
	type GridColumn,
} from './editable-grid.model.ts';
import { type GridStore } from './editable-grid.store.ts';

/** How many suggestions a cell shows at most. */
const SUGGESTIONS = 8;

/** The list of a cell, open: its options, the one the arrows are on and the text they were found for. */
export interface GridSuggestionList {
	active: number;
	anchor: RefObject<HTMLInputElement | null>;
	column: GridColumn;
	/** The arrows walked the list: only then Tab takes an option. */
	hasMoved: boolean;
	/** The mark is where the pointer moved: a tint, without the ring of the arrows. */
	isPointed: boolean;
	items: readonly EditableGridSuggestion[];
	row: number;
	text: string;
}

/**
 * The id of an option of the list.
 *
 * @param listId - the id of the list
 * @param position - the place of the option in it
 *
 * @returns its id
 */
export const suggestionId = (listId: string, position: number) =>
	`${listId}-${position}`;

/**
 * What the cells of a column with `suggest` offer while they are typed in: a list
 * under the cell (the focus stays in it), asked once the typing rests, walked with
 * the arrows and taken with Enter, Tab or a press. Never while pasting, filling or
 * undoing; a newer search drops the one before, and a late answer never replaces it.
 *
 * @param options - the state of the grid, the id of the list and the texts
 *
 * @returns the list while it is open, what the foot says of it, and its handlers
 */
export const useGridSuggestions = ({
	listId,
	store,
	texts,
}: {
	listId: string;
	store: GridStore;
	texts: EditableGridTexts;
}) => {
	const [list, setList] = useState<GridSuggestionList | null>(null);
	const [note, setNote] = useState('');
	const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
	const request = useRef<AbortController>(undefined);
	// the answers already had, per column and text: typing back never asks again
	const [known] = useState(
		() => new Map<string, Map<string, readonly EditableGridSuggestion[]>>(),
	);
	const bulk = useSyncExternalStore(store.subscribe, store.bulk);
	const [seen, setSeen] = useState(bulk);

	// a change of several rows (a paste, a fill, an undo) closes the list
	if (seen !== bulk) {
		setSeen(bulk);
		setList(null);
	}

	const cancel = () => {
		clearTimeout(timer.current);
		request.current?.abort();
		request.current = undefined;
	};

	useEffect(() => cancel, [bulk]);

	const close = () => {
		cancel();
		setList(null);
		store.setSuggesting(null);
	};

	const mark = (
		current: GridSuggestionList,
		active: number,
		isPointed: boolean,
	) => {
		setList({
			...current,
			active,
			// the pointer resting on the list does not make Tab take an option
			hasMoved: current.hasMoved || !isPointed,
			isPointed,
		});
		store.setSuggesting({
			listId,
			active: suggestionId(listId, active),
			key: current.column.key,
			row: current.row,
		});
	};

	/** Takes an option into its cell, as a confirmed edit. */
	const pick = (current: GridSuggestionList, position: number) => {
		const item = current.items.at(position);
		const { column, row } = current;

		close();

		if (!item) return;

		// what describes it is known already: the lookup cell says it at once
		if (item.lookup !== undefined && store.lookupColumn() === column.key)
			store.prefillLookup(item.value.trim(), item.lookup);

		store.type(row, column.key, item.value);
		store.commit(row, column.key, true);
		column.suggest?.onPick?.(item);
	};

	const show = (
		control: HTMLInputElement,
		row: number,
		column: GridColumn,
		items: readonly EditableGridSuggestion[],
	) => {
		setNote(texts.suggestions(items.length));

		if (items.length === 0) {
			close();

			return;
		}

		setList({
			active: 0,
			anchor: { current: control },
			column,
			hasMoved: false,
			isPointed: false,
			items,
			row,
			text: control.value.trim(),
		});
		store.setSuggesting({
			listId,
			active: suggestionId(listId, 0),
			key: column.key,
			row,
		});
	};

	const search = async (
		control: HTMLInputElement,
		row: number,
		column: GridColumn,
		text: string,
	) => {
		const suggest = column.suggest;

		if (!suggest || document.activeElement !== control) return;

		const answers = known.get(column.key) ?? new Map();
		// `cache: false`: the answers change with what was typed or picked (a search that ranks)
		const isKept = suggest.cache !== false;
		let items = isKept ? answers.get(text) : undefined;

		known.set(column.key, answers);

		if (!items) {
			const mine = new AbortController();

			request.current = mine;

			try {
				const found = await suggest.search(text, {
					row: { ...store.rows()[row]?.cells },
					signal: mine.signal,
				});

				items = found.slice(0, SUGGESTIONS);
			} catch {
				// a search that failed or was aborted: no list (the cell keeps what is typed)
				items = undefined;
			}

			// a newer search started, or this one failed: a late answer never replaces it
			if (request.current !== mine || mine.signal.aborted || !items)
				return;

			request.current = undefined;

			if (isKept) answers.set(text, items);
		}

		// the cell was left, or its text changed while waiting
		if (document.activeElement === control && control.value.trim() === text)
			show(control, row, column, items);
	};

	return {
		close,
		list,
		note,
		/**
		 * The focus left a cell: its list closes.
		 *
		 * @param control - the cell that lost the focus
		 */
		handleBlur: (control: Element) => {
			if (list?.anchor.current === control) close();
			else if (!list) cancel();
		},
		/**
		 * The keys of a cell while its list is open.
		 *
		 * @param event - a keydown of the cell
		 *
		 * @returns whether the list took the key
		 */
		handleKey: (event: KeyboardEvent) => {
			if (list?.anchor.current !== event.target) return false;

			switch (event.key) {
				case 'ArrowDown':
				case 'ArrowUp': {
					event.preventDefault();
					mark(
						list,
						(list.active +
							(event.key === 'ArrowDown' ? 1 : -1) +
							list.items.length) %
							list.items.length,
						false,
					);

					return true;
				}
				case 'Enter': {
					event.preventDefault();
					pick(list, list.active);

					return true;
				}
				case 'Escape': {
					event.preventDefault();
					close();

					return true;
				}
				case 'Tab': {
					// An option the arrows chose is taken; otherwise what was typed stays (the code
					// of a fast typist is never replaced). Tab still goes to the next cell
					if (list.hasMoved) pick(list, list.active);
					else close();

					return true;
				}
				default: {
					return false;
				}
			}
		},
		/**
		 * Takes the option pressed.
		 *
		 * @param position - its place in the list
		 */
		handlePick: (position: number) => {
			if (list) pick(list, position);
		},
		/**
		 * The pointer moved over an option.
		 *
		 * @param position - its place in the list
		 */
		handlePoint: (position: number) => {
			if (list && !(list.isPointed && list.active === position))
				mark(list, position, true);
		},
		/**
		 * A cell was typed in: its suggestions are asked once the typing rests.
		 *
		 * @param control - the cell
		 * @param row - its row
		 * @param column - its column
		 */
		schedule: (
			control: HTMLInputElement,
			row: number,
			column: GridColumn,
		) => {
			const suggest = column.suggest;

			if (!suggest) return;

			cancel();

			const text = control.value.trim();

			if (text.length < (suggest.minLength ?? 1) || store.isMulti()) {
				close();

				return;
			}

			timer.current = setTimeout(() => {
				void search(control, row, column, text);
			}, suggest.delay ?? 200);
		},
	};
};

export type GridSuggestions = ReturnType<typeof useGridSuggestions>;
