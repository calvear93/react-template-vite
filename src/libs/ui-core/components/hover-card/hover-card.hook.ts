import {
	type FocusEvent,
	type KeyboardEvent,
	type MouseEvent,
	type PointerEvent,
	type RefObject,
	useEffect,
	useRef,
	useState,
} from 'react';
import { useOutsidePress } from '../../internal/use-outside-press.hook.ts';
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
 * With `openOnTap`, a tap of a touch screen or a pen on the link opens the card
 * too, as they have no hover: it goes with another tap on the link, a press
 * outside, or when the focus leaves. A mouse press never opens it.
 *
 * @param options - the delays, whether it is disabled, and the element that holds the link and the card
 *
 * @returns whether it is open, and the handlers of its root
 */
export const useHoverCard = ({
	closeDelay,
	disabled,
	openDelay,
	openOnTap,
	root,
}: UseHoverCardOptions) => {
	const [isOpen, setIsOpen] = useState(false);
	const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
	// what keeps the card: the keyboard's focus, the pointer over it, or a tap
	const keptBy = useRef<'focus' | 'pointer' | 'tap'>(undefined);
	// what pressed the link last, until its click: a key presses nothing
	const pressedWith = useRef<string>(undefined);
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

	// a tap has no pointer that leaves: a press anywhere else puts its card away
	useOutsidePress(isOpen && openOnTap, [root], () => {
		if (keptBy.current === 'tap') settle(false);
	});

	return {
		isOpen: isOpen && !disabled,
		handlers: {
			onBlur: (event: FocusEvent) => {
				// the focus went into the card, or back to the link: it stays
				if (root.current?.contains(event.relatedTarget)) return;

				isPressed.current = false;

				if (keptBy.current === 'focus' || keptBy.current === 'tap')
					settle(false);
			},
			onClick: (event: MouseEvent) => {
				const pointer = pressedWith.current;

				pressedWith.current = undefined;

				// a mouse hovers and a key has the focus: only what can do neither taps
				if (!openOnTap || pointer === undefined || pointer === 'mouse')
					return;

				const link = root.current?.firstElementChild;

				// a tap inside the card is the card's own
				if (!(
					event.target instanceof Node && link?.contains(event.target)
				))
					return;

				if (isOpen) settle(false);
				else {
					keptBy.current = 'tap';
					settle(true);
				}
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
				// a touch screen says the mouse came, right before the click of its tap
				if (keptBy.current === 'focus' || keptBy.current === 'tap')
					return;

				keptBy.current = 'pointer';
				// open already (the pointer is back from the gap): it only stays
				settle(true, isOpen ? 0 : openDelay);
			},
			onMouseLeave: () => {
				if (keptBy.current === 'pointer') settle(false, closeDelay);
			},
			onPointerDown: (event: PointerEvent) => {
				isPressed.current = true;
				pressedWith.current = event.pointerType;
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
	/** A tap of a touch screen or a pen on the link opens and closes the card. */
	openOnTap: boolean;
	/** What holds the link (its first child) and the card. */
	root: RefObject<HTMLElement | null>;
}
