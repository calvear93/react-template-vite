import { use, useEffect, useRef, useState } from 'react';
import { UiContextException } from '../../exceptions/ui-context.exception.ts';
import { DialogsContext } from '../alert-dialog/dialogs.context.ts';

/** What can take the focus inside a row: its first field, its first control. */
const FOCUSABLE =
	'input:not([type="hidden"]):not(:disabled), select:not(:disabled), textarea:not(:disabled), button:not(:disabled), [tabindex]:not([tabindex="-1"])';

/** Which way a row moves; also the `data-move` of the button that moves it so. */
export type RepeaterDirection = 'down' | 'up';

/** Where the focus goes once the rows are drawn again. */
type FocusTarget =
	'add' | { key: string; part: RepeaterDirection | 'field' | 'row' };

/** The texts the removal asks with and a move is said with. */
export interface RepeaterTexts {
	cancel: string;
	confirm: string;
	confirmTitle: (label: string) => string;
	moved: (label: string, position: number, total: number) => string;
}

/**
 * Adds, removes and moves the items of a Repeater, and puts the focus where the
 * person can go on: in the first field of a row added; on the row that took the
 * place of one removed (the one before, when it was the last), or on «Add»
 * when none is left; on the same «Move up» / «Move down» of a row moved (the other one
 * once it reaches an end), its new place said politely. A removal may ask first,
 * through the dialogs of UiProvider.
 *
 * @param options - the items, how to make and key them, the limits and the change
 *
 * @returns the refs of the rows, the add button and the actions
 */
export const useRepeater = <T>({
	confirmRemove,
	createItem,
	getKey,
	items,
	max,
	min,
	onValueChange,
	texts,
}: {
	items: readonly T[];
	max: number;
	min: number;
	texts: RepeaterTexts;
	confirmRemove?: boolean | ((item: T) => boolean);
	createItem: () => T;
	getKey: (item: T) => string;
	onValueChange: (items: T[]) => void;
}) => {
	const dialogs = use(DialogsContext);
	const rows = useRef(new Map<string, HTMLElement>());
	const bodies = useRef(new Map<string, HTMLElement>());
	const addButton = useRef<HTMLButtonElement>(null);
	const pending = useRef<FocusTarget>(undefined);
	const [announcement, setAnnouncement] = useState('');

	// the focus is put once the rows it goes to are in the page
	useEffect(() => {
		const target = pending.current;

		if (!target) return;

		pending.current = undefined;

		const row = target === 'add' ? undefined : rows.current.get(target.key);
		const field =
			target !== 'add' && target.part === 'field'
				? bodies.current
						.get(target.key)
						?.querySelector<HTMLElement>(FOCUSABLE)
				: undefined;
		const mover =
			target !== 'add' && (target.part === 'up' || target.part === 'down')
				? row?.querySelector<HTMLElement>(
						`[data-move='${target.part}']`,
					)
				: undefined;
		const goal =
			target === 'add' ? addButton.current : (field ?? mover ?? row);

		// a «Remove …?» still closing gives the focus back to the «Remove» that is gone when it
		// closes (the body): the focus is put after it
		const closing = document.querySelector('dialog[open]');

		if (closing) {
			const put = () => goal?.focus();

			closing.addEventListener('close', put, { once: true });

			return () => closing.removeEventListener('close', put);
		}

		goal?.focus();
	});

	const canAdd = items.length < max;
	const canRemove = items.length > min;

	const add = () => {
		if (!canAdd) return;

		const item = createItem();

		pending.current = { key: getKey(item), part: 'field' };
		onValueChange([...items, item]);
	};

	const remove = async (index: number, label: string) => {
		if (!canRemove) return;

		const item = items[index];
		const asks =
			typeof confirmRemove === 'function'
				? confirmRemove(item)
				: Boolean(confirmRemove);

		if (asks) {
			if (!dialogs) throw new UiContextException();

			const isSure = await dialogs.confirm({
				confirmLabel: texts.confirm,
				labels: { cancel: texts.cancel },
				title: texts.confirmTitle(label),
				tone: 'danger',
			});

			if (!isSure) return;
		}

		const next = items.filter((_, position) => position !== index);
		const heir = next[Math.min(index, next.length - 1)];

		pending.current = heir ? { key: getKey(heir), part: 'row' } : 'add';
		onValueChange(next);
	};

	/**
	 * Moves an item one place, keeps the focus on the button that moved it (the
	 * other one once it reaches an end) and says where it went.
	 *
	 * @param index - its place, from 0
	 * @param direction - which way
	 * @param label - its name before the move («Contact 2»)
	 */
	const move = (
		index: number,
		direction: RepeaterDirection,
		label: string,
	) => {
		const to = direction === 'up' ? index - 1 : index + 1;

		if (to < 0 || to >= items.length) return;

		const next = items.with(index, items[to]).with(to, items[index]);
		const isAtEnd = to === 0 || to === items.length - 1;
		const other = direction === 'up' ? 'down' : 'up';

		pending.current = {
			key: getKey(items[index]),
			part: isAtEnd ? other : direction,
		};
		setAnnouncement(texts.moved(label, to + 1, items.length));
		onValueChange(next);
	};

	/**
	 * The ref of a part of a row, kept by its key while it is in the page.
	 *
	 * @param parts - the rows or their bodies
	 * @param key - the key of the item
	 *
	 * @returns the callback ref
	 */
	const keep =
		(parts: typeof rows, key: string) => (node: HTMLElement | null) => {
			if (node) parts.current.set(key, node);
			else parts.current.delete(key);
		};

	return {
		add,
		addButton,
		announcement,
		canAdd,
		canRemove,
		move,
		remove,
		bodyRef: (key: string) => keep(bodies, key),
		rowRef: (key: string) => keep(rows, key),
	};
};
