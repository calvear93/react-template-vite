import { type FocusEvent, type KeyboardEvent, type RefObject } from 'react';
import { useOutsidePress } from './use-outside-press.hook.ts';

/**
 * Takes an Escape for a panel alone: the key is prevented and goes no further, so
 * the dialog the panel may be in does not close with it. Any other key is left
 * as it came.
 *
 * @example
 * ```ts
 * if (isOpen && takeEscape(event)) close();
 * ```
 *
 * @param event - a keydown of the panel, or of the control that opens it
 *
 * @returns whether the key was an Escape, now taken
 */
export const takeEscape = (event: KeyboardEvent) => {
	if (event.key !== 'Escape') return false;

	event.preventDefault();
	event.stopPropagation();

	return true;
};

/**
 * How a panel that hangs from a control is dismissed (a popover, a menu, the
 * calendar of a date, a list of options): a press outside of `root` closes it
 * while it is open, and its two handlers close it on Escape and when the focus
 * leaves `root`.
 *
 * `closeOnEscape` has no guard of its own: a panel still hears keys while it
 * leaves the page, and that Escape is its own too, never one for the dialog
 * around it. A control that also hears the keys while its panel is closed asks
 * `isOpen` before calling it.
 *
 * @example
 * ```ts
 * const dismiss = usePanelDismiss({ close: () => setIsOpen(false), isOpen, root });
 *
 * <div ref={root} onBlur={dismiss.closeOnBlur}>
 *   <Popup onKeyDown={(event) => dismiss.closeOnEscape(event, trigger.current)} />
 * </div>
 * ```
 *
 * @param options - whether the panel is open, the element that holds it and its control, and what closes it
 *
 * @returns the handlers of Escape and of the focus that leaves
 */
export const usePanelDismiss = ({
	close,
	isOpen,
	root,
}: {
	isOpen: boolean;
	root: RefObject<HTMLElement | null>;
	close: () => void;
}) => {
	useOutsidePress(isOpen, [root], close);

	return {
		/**
		 * Closes when the focus went out of `root`; a panel that is closed already is
		 * not closed again.
		 *
		 * @param event - a blur that bubbled to `root`
		 *
		 * @returns whether the focus left `root`, open or not
		 */
		closeOnBlur: (event: FocusEvent) => {
			if (root.current?.contains(event.relatedTarget)) return false;
			if (isOpen) close();

			return true;
		},
		/**
		 * Closes on Escape, taken for the panel alone, and gives the focus to `refocus`.
		 *
		 * @param event - a keydown of the panel or of its control
		 * @param refocus - what gets the focus once closed: the control that opened it
		 *
		 * @returns whether the key was an Escape
		 */
		closeOnEscape: (event: KeyboardEvent, refocus?: HTMLElement | null) => {
			if (!takeEscape(event)) return false;

			close();
			refocus?.focus();

			return true;
		},
	};
};
