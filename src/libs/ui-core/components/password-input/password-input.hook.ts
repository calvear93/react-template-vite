import {
	type KeyboardEvent,
	type RefObject,
	useLayoutEffect,
	useRef,
	useState,
} from 'react';

/** Where the caret of a field is, to put it back. */
interface Caret {
	direction: HTMLInputElement['selectionDirection'];
	end: number | null;
	start: number | null;
}

/**
 * What a password field keeps besides its value: whether what was typed is
 * shown, and whether Caps Lock is on (known only from a key pressed in the
 * field, and forgotten when the field is left).
 *
 * A browser moves the caret when an input changes its type: the hook reads it
 * before the change and puts it back after, when the field has the focus.
 *
 * @param input - the field
 *
 * @returns the two states and the handlers that change them
 */
export const usePasswordInput = (input: RefObject<HTMLInputElement | null>) => {
	const [isVisible, setIsVisible] = useState(false);
	const [isCapsLockOn, setIsCapsLockOn] = useState(false);
	const caret = useRef<Caret | undefined>(undefined);

	useLayoutEffect(() => {
		const kept = caret.current;

		caret.current = undefined;

		if (kept)
			input.current?.setSelectionRange(
				kept.start,
				kept.end,
				kept.direction ?? undefined,
			);
	}, [input, isVisible]);

	const toggle = () => {
		const field = input.current;

		if (field && document.activeElement === field)
			caret.current = {
				direction: field.selectionDirection,
				end: field.selectionEnd,
				start: field.selectionStart,
			};

		setIsVisible((shown) => !shown);
	};

	const readCapsLock = (event: KeyboardEvent<HTMLInputElement>) =>
		setIsCapsLockOn(event.getModifierState('CapsLock'));

	const forgetCapsLock = () => setIsCapsLockOn(false);

	return { forgetCapsLock, isCapsLockOn, isVisible, readCapsLock, toggle };
};
