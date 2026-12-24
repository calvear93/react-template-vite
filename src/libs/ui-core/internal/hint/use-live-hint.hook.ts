import { type KeyboardEvent, type SyntheticEvent, useState } from 'react';

/** The keys that move around, or that the Tooltip answers itself: the hint stays with them. */
const QUIET_KEYS = new Set([
	'Alt',
	'Control',
	'Escape',
	'Meta',
	'Shift',
	'Tab',
]);

/**
 * The hint of a control that changes with it: what a select has chosen, a text only when
 * it is cut. It is read when the pointer or the focus comes in, right before a Tooltip
 * shows it, and an empty one shows nothing. A key that uses the control (it opens a list,
 * chooses) puts it away, as a press does.
 *
 * It is for the eyes only: what it says must already be what a reader hears of the control
 * (`describes={false}`).
 *
 * @example
 * ```tsx
 * const hint = useLiveHint((cell: HTMLElement) => (isCut(cell) ? cell.innerText : ''));
 *
 * <Tooltip content={hint.text} describes={false} disabled={!hint.isOn}>
 *   <span {...hint.handlers}>{text}</span>
 * </Tooltip>
 * ```
 *
 * @param read - the hint for now, from the element that has the handlers
 *
 * @returns the hint, whether there is one, and the handlers of its element
 */
export const useLiveHint = <E extends Element>(
	read: (element: E) => string | undefined,
) => {
	const [hint, setHint] = useState({ isOn: false, text: '' });

	// the text stays while its bubble goes away: it does not leave empty
	const hide = () => {
		setHint((last) => (last.isOn ? { ...last, isOn: false } : last));
	};

	const show = ({ currentTarget }: SyntheticEvent<E>) => {
		const text = read(currentTarget);

		if (text)
			setHint((last) =>
				last.isOn && last.text === text ? last : { isOn: true, text },
			);
		else hide();
	};

	return {
		...hint,
		handlers: {
			onFocus: show,
			onPointerEnter: show,
			onKeyDown: (event: KeyboardEvent<E>) => {
				if (!QUIET_KEYS.has(event.key)) hide();
			},
		},
	};
};
