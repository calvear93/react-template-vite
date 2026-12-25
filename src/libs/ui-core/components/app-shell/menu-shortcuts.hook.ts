import { type RefObject, useEffect, useState } from 'react';
import { isPageCovered } from '../../internal/page-covered.ts';
import { useHotkeys } from '../../internal/use-hotkeys.hook.ts';

/** How many links of a menu have a shortcut: the digits of one key. */
export const MENU_SHORTCUTS = 9;

/** How long Alt is held before the numbers show: Alt + 1 pressed at once draws nothing. */
const HOLD = 250;

/**
 * The shortcuts of the menu of an AppShell: Alt + 1 to 9 follow the link in that
 * place, also while the person types. Alt and not Ctrl: Ctrl + 1 to 9 changes the tab
 * in every browser. AltGr is Ctrl + Alt for the browser, so it is another combination.
 *
 * @param enabled - whether the menu has them
 * @param navigation - the element with the links
 *
 * @returns whether the numbers show: Alt is being held
 */
export const useMenuShortcuts = (
	enabled: boolean,
	navigation: RefObject<HTMLElement | null>,
) => {
	const [isHeld, setIsHeld] = useState(false);
	const linkAt = (place: number) =>
		navigation.current?.querySelectorAll('a')[place];

	useHotkeys(
		Array.from({ length: enabled ? MENU_SHORTCUTS : 0 }, (_, place) => ({
			editable: true,
			keys: `alt+${place + 1}`,
			enabled: () => Boolean(linkAt(place)) && !isPageCovered(),
			onPress: () => linkAt(place)?.click(),
		})),
	);

	useEffect(() => {
		if (!enabled) return;

		let timer: ReturnType<typeof setTimeout> | undefined;
		// the numbers were shown, or one was used: the release of Alt is not for the browser
		let isUsed = false;

		const hide = () => {
			clearTimeout(timer);
			setIsHeld(false);
		};

		const handleKeyDown = (event: KeyboardEvent) => {
			const isAlone = !event.ctrlKey && !event.shiftKey && !event.metaKey;

			if (event.key !== 'Alt' || !isAlone) {
				// a number that ran, or another combination (Alt + Tab, Alt + ←)
				if (event.defaultPrevented) isUsed = true;
				hide();

				return;
			}

			if (event.repeat || isPageCovered()) return;

			isUsed = false;
			timer = setTimeout(() => {
				isUsed = true;
				setIsHeld(true);
			}, HOLD);
		};

		const handleKeyUp = (event: KeyboardEvent) => {
			if (event.key !== 'Alt') return;

			hide();
			// Alt alone gives the focus to the menu of the browser: not after using it here
			if (isUsed) event.preventDefault();
			isUsed = false;
		};

		// after the shortcuts, which listen in the document: a number that ran is known
		window.addEventListener('keydown', handleKeyDown);
		window.addEventListener('keyup', handleKeyUp);
		window.addEventListener('blur', hide);

		return () => {
			hide();
			window.removeEventListener('keydown', handleKeyDown);
			window.removeEventListener('keyup', handleKeyUp);
			window.removeEventListener('blur', hide);
		};
	}, [enabled]);

	return isHeld;
};
