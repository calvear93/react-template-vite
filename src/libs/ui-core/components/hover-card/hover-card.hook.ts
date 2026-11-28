import {
	type FocusEvent,
	type KeyboardEvent,
	type RefObject,
	useEffect,
	useRef,
	useState,
} from 'react';
import { takeEscape } from '../../internal/use-panel-dismiss.hook.ts';

/**
 * The behaviour of a HoverCard: the card opens once the pointer has rested on
 * its link for `openDelay` ms, and at once when the keyboard brings the focus to
 * the link or into the card (not the focus of a press: that one is a click).
 * Opened by the pointer, it goes `closeDelay` ms after the pointer leaves the
 * link and the card, so the pointer can cross the gap between them; opened by
 * the keyboard, it goes when the focus leaves them. Escape closes it and brings
 * the focus back to the link when it was in the card.
 *
 * @param options - the delays, whether it is disabled, and the element that holds the link and the card
 *
 * @returns whether it is open, and the handlers of its root
 */
export const useHoverCard = ({
	closeDelay,
	disabled,
	openDelay,
	root,
}: UseHoverCardOptions) => {
	const [isOpen, setIsOpen] = useState(false);
	const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
	// what keeps the card: the keyboard's focus, or the pointer over it
	const keptBy = useRef<'focus' | 'pointer'>(undefined);
	// a press focuses the link too (and Escape gives the focus back to it): neither asks for the card
	const isPressed = useRef(false);

	const settle = (open: boolean, delay = 0) => {
		clearTimeout(timer.current);

		if (!open) keptBy.current = undefined;
		if (open && disabled) return;
		if (delay === 0) setIsOpen(open);
		else timer.current = setTimeout(() => setIsOpen(open), delay);
	};

	// a link that leaves the page takes its wait with it
	useEffect(() => () => clearTimeout(timer.current), []);

	return {
		isOpen: isOpen && !disabled,
		handlers: {
			onBlur: (event: FocusEvent) => {
				// the focus went into the card, or back to the link: it stays
				if (root.current?.contains(event.relatedTarget)) return;

				isPressed.current = false;

				if (keptBy.current === 'focus') settle(false);
			},
			onFocus: () => {
				if (isPressed.current) {
					isPressed.current = false;

					return;
				}

				keptBy.current = 'focus';
				settle(true);
			},
			onKeyDown: (event: KeyboardEvent) => {
				if (!isOpen || !takeEscape(event)) return;

				settle(false);

				// from inside the card, the focus goes back to the link
				const link = root.current?.firstElementChild;

				if (link instanceof HTMLElement && link !== event.target) {
					// a focus given back, not one that asks for the card again
					isPressed.current = true;
					link.focus();
				}
			},
			onMouseEnter: () => {
				if (keptBy.current === 'focus') return;

				keptBy.current = 'pointer';
				// open already (the pointer is back from the gap): it only stays
				settle(true, isOpen ? 0 : openDelay);
			},
			onMouseLeave: () => {
				if (keptBy.current === 'pointer') settle(false, closeDelay);
			},
			onPointerDown: () => {
				isPressed.current = true;
			},
		},
	};
};

export interface UseHoverCardOptions {
	/** How long the card stays once the pointer leaves, in ms. */
	closeDelay: number;
	/** No card for now. */
	disabled: boolean;
	/** How long the pointer rests on the link before the card opens, in ms. */
	openDelay: number;
	/** What holds the link (its first child) and the card. */
	root: RefObject<HTMLElement | null>;
}
