import { useEffect, useEffectEvent } from 'react';

/** A shortcut of the keyboard and what it does. */
export interface Hotkey {
	/**
	 * The keys, joined by «+»: modifiers (`mod`, `ctrl`, `meta`, `alt`, `shift`) and
	 * one key, by its `KeyboardEvent.key` in any case (`'mod+k'`, `'shift+mod+p'`,
	 * `'escape'`, `'/'`). `mod` is ⌘ on an Apple system and Ctrl elsewhere.
	 */
	keys: string;
	/** It also runs while the person types in a field. Default: it waits outside one. */
	editable?: boolean;
	/** Off while `false`; a function is asked when the keys are pressed. */
	enabled?: boolean | (() => boolean);
	onPress: (event: KeyboardEvent) => void;
}

const MODIFIERS = ['alt', 'ctrl', 'meta', 'shift'] as const;

/**
 * Whether the browser runs on an Apple system, where the key of shortcuts is ⌘.
 *
 * @returns whether it is an Apple system
 */
export const isApplePlatform = () => {
	const { platform, userAgentData } = navigator as Navigator & {
		userAgentData?: { platform: string };
	};

	return /ipad|iphone|ipod|mac/iu.test(userAgentData?.platform ?? platform);
};

/**
 * Whether a key pressed is a shortcut: its key, every modifier it names and no
 * other (Shift + Ctrl + P is not Ctrl + P). The key + is written last (`'ctrl++'`).
 * Alt with a digit is the key of the row over the letters, whatever it writes there
 * (Option + 1 is «¡» on an Apple keyboard), and never the one of the numeric pad,
 * which types a character by its code on Windows.
 *
 * @example
 * ```ts
 * matchesHotkey('mod+k', event, isApplePlatform());
 * ```
 *
 * @param keys - the shortcut (`'mod+k'`)
 * @param event - the key pressed
 * @param isApple - whether `mod` stands for ⌘
 *
 * @returns whether it is the shortcut
 */
export const matchesHotkey = (
	keys: string,
	event: KeyboardEvent,
	isApple: boolean,
) => {
	const combination = keys.toLowerCase();
	// the key + closes its hotkey ('ctrl++', or '+' alone): the last + is the key, not a separator
	const isPlus = combination.endsWith('+');
	const parts = (isPlus ? combination.slice(0, -1) : combination).split('+');
	const key = isPlus ? '+' : parts.at(-1);
	const wanted = new Set(
		parts
			.slice(0, -1)
			.map((part) =>
				part === 'mod' ? (isApple ? 'meta' : 'ctrl') : part,
			),
	);
	const held = {
		alt: event.altKey,
		ctrl: event.ctrlKey,
		meta: event.metaKey,
		shift: event.shiftKey,
	};

	const isPressed =
		wanted.has('alt') && /^\d$/u.test(key ?? '') && event.code
			? event.code === `Digit${key}`
			: // a keydown may carry no key (the autofill of a browser sends one): it is no hotkey
				(event.key as string | undefined)?.toLowerCase() === key;

	return (
		isPressed &&
		MODIFIERS.every((modifier) => held[modifier] === wanted.has(modifier))
	);
};

/** Whether a key comes from where the person types: a field or an editable text. */
const isEditable = (target: EventTarget | null) =>
	target instanceof HTMLElement &&
	(target.isContentEditable ||
		target.closest(
			'input, textarea, select, [contenteditable=""], [contenteditable="true"]',
		) !== null);

/**
 * Shortcuts of the keyboard for the whole page while the component is on it.
 * One that matches runs and keeps the key from the browser (Ctrl + K does not
 * reach its search bar). Keys typed in a field are left to it unless the shortcut
 * is `editable`.
 *
 * @example
 * ```ts
 * useHotkeys([{ keys: 'mod+k', editable: true, onPress: () => setIsOpen(true) }]);
 * ```
 *
 * @param hotkeys - the shortcuts
 */
export const useHotkeys = (hotkeys: readonly Hotkey[]) => {
	// the listener reads the shortcuts of the last render
	const handleKeyDown = useEffectEvent((event: KeyboardEvent) => {
		const isApple = isApplePlatform();
		const isTyping = isEditable(event.target);

		for (const hotkey of hotkeys) {
			const { enabled = true } = hotkey;

			if (isTyping && !hotkey.editable) continue;
			if (!matchesHotkey(hotkey.keys, event, isApple)) continue;
			if (!(typeof enabled === 'function' ? enabled() : enabled))
				continue;

			event.preventDefault();
			hotkey.onPress(event);

			return;
		}
	});

	useEffect(() => {
		const listener = (event: KeyboardEvent) => handleKeyDown(event);

		document.addEventListener('keydown', listener);

		return () => document.removeEventListener('keydown', listener);
	}, []);
};
