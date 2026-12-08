import { use, useEffect, useRef } from 'react';
import { UiContextException } from '../../exceptions/ui-context.exception.ts';
import { DialogsContext } from '../alert-dialog/dialogs.context.ts';

/** What can take the focus inside a row: its first field, its first control. */
const FOCUSABLE =
	'input:not([type="hidden"]):not(:disabled), select:not(:disabled), textarea:not(:disabled), button:not(:disabled), [tabindex]:not([tabindex="-1"])';

/** Where the focus goes once the rows are drawn again. */
type FocusTarget = 'add' | { key: string; part: 'field' | 'row' };

/** The texts the removal asks with. */
export interface RemovalTexts {
	cancel: string;
	confirm: string;
	confirmTitle: (label: string) => string;
}

/**
 * Adds and removes the items of a Repeater, and puts the focus where the person
 * can go on: in the first field of a row added; on the row that took the place of
 * one removed (the one before, when it was the last), or on «Agregar» when none is
 * left. A removal may ask first, through the dialogs of UiProvider.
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
	onChange,
	texts,
}: {
	items: readonly T[];
	max: number;
	min: number;
	texts: RemovalTexts;
	confirmRemove?: boolean | ((item: T) => boolean);
	createItem: () => T;
	getKey: (item: T) => string;
	onChange: (items: T[]) => void;
}) => {
	const dialogs = use(DialogsContext);
	const rows = useRef(new Map<string, HTMLElement>());
	const bodies = useRef(new Map<string, HTMLElement>());
	const addButton = useRef<HTMLButtonElement>(null);
	const pending = useRef<FocusTarget>(undefined);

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
		const goal = target === 'add' ? addButton.current : (field ?? row);

		// a «¿Quitar …?» still closing gives the focus back to the «Quitar» that is gone when it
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
		onChange([...items, item]);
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
				cancelLabel: texts.cancel,
				confirmLabel: texts.confirm,
				title: texts.confirmTitle(label),
				tone: 'danger',
			});

			if (!isSure) return;
		}

		const next = items.filter((_, position) => position !== index);
		const heir = next[Math.min(index, next.length - 1)];

		pending.current = heir ? { key: getKey(heir), part: 'row' } : 'add';
		onChange(next);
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
		canAdd,
		canRemove,
		remove,
		bodyRef: (key: string) => keep(bodies, key),
		rowRef: (key: string) => keep(rows, key),
	};
};
