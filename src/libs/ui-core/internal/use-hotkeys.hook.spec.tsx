import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import {
	type Hotkey,
	isApplePlatform,
	matchesHotkey,
	useHotkeys,
} from './use-hotkeys.hook.ts';

const Keys = ({ hotkeys }: { hotkeys: readonly Hotkey[] }) => {
	useHotkeys(hotkeys);

	return (
		<>
			<input aria-label='Nombre' />
			<div aria-label='Nota' contentEditable role='textbox' />
			<button type='button'>Guardar</button>
		</>
	);
};

const platform = (name: string) =>
	vi.spyOn(navigator, 'platform', 'get').mockReturnValue(name);

describe(useHotkeys, () => {
	// hooks
	afterEach(() => {
		cleanup();
		vi.restoreAllMocks();
	});

	// tests
	test('runs a combination pressed anywhere but in a field, and keeps the key from the browser', () => {
		const onPress = vi.fn();

		platform('Win32');
		render(<Keys hotkeys={[{ keys: 'mod+k', onPress }]} />);

		const pressed = fireEvent.keyDown(screen.getByRole('button'), {
			ctrlKey: true,
			key: 'k',
		});

		expect(onPress).toHaveBeenCalledOnce();
		// fireEvent says false when the default was prevented
		expect(pressed).toBe(false);
	});

	test('takes ⌘ as mod on an Apple system, and not Ctrl', () => {
		const onPress = vi.fn();

		platform('MacIntel');
		render(<Keys hotkeys={[{ keys: 'mod+k', onPress }]} />);

		fireEvent.keyDown(document.body, { ctrlKey: true, key: 'k' });
		expect(onPress).not.toHaveBeenCalled();

		fireEvent.keyDown(document.body, { key: 'K', metaKey: true });
		expect(onPress).toHaveBeenCalledOnce();
	});

	test('leaves the keys typed in a field alone unless the hotkey asks for them', () => {
		const inField = vi.fn();
		const anywhere = vi.fn();

		platform('Linux x86_64');
		render(
			<Keys
				hotkeys={[
					{ keys: '/', onPress: inField },
					{ editable: true, keys: 'mod+k', onPress: anywhere },
				]}
			/>,
		);

		fireEvent.keyDown(screen.getByRole('textbox', { name: 'Nombre' }), {
			key: '/',
		});
		fireEvent.keyDown(screen.getByRole('textbox', { name: 'Nota' }), {
			key: '/',
		});
		fireEvent.keyDown(screen.getByRole('textbox', { name: 'Nombre' }), {
			ctrlKey: true,
			key: 'k',
		});

		expect(inField).not.toHaveBeenCalled();
		expect(anywhere).toHaveBeenCalledOnce();
	});

	test('asks for every modifier named and no other', () => {
		const onPress = vi.fn();

		platform('Win32');
		render(<Keys hotkeys={[{ keys: 'shift+mod+p', onPress }]} />);

		fireEvent.keyDown(document.body, { ctrlKey: true, key: 'p' });
		fireEvent.keyDown(document.body, {
			altKey: true,
			ctrlKey: true,
			key: 'P',
			shiftKey: true,
		});
		expect(onPress).not.toHaveBeenCalled();

		fireEvent.keyDown(document.body, {
			ctrlKey: true,
			key: 'P',
			shiftKey: true,
		});
		expect(onPress).toHaveBeenCalledOnce();
	});

	test('does nothing for a hotkey turned off, nor after it leaves the page', () => {
		const onPress = vi.fn();

		platform('Win32');
		const { unmount } = render(
			<Keys hotkeys={[{ enabled: false, keys: 'escape', onPress }]} />,
		);

		fireEvent.keyDown(document.body, { key: 'Escape' });
		unmount();
		render(<Keys hotkeys={[{ keys: 'escape', onPress }]} />);
		cleanup();
		fireEvent.keyDown(document.body, { key: 'Escape' });

		expect(onPress).not.toHaveBeenCalled();
	});

	test('reads the platform from the user agent data when the browser gives it', () => {
		Object.defineProperty(navigator, 'userAgentData', {
			configurable: true,
			value: { platform: 'macOS' },
		});
		platform('Win32');

		expect(isApplePlatform()).toBe(true);

		Reflect.deleteProperty(navigator, 'userAgentData');
	});

	test('matches no hotkey for a key event that carries no key', () => {
		// the autofill of a browser sends a keydown without one
		const pressed = new KeyboardEvent('keydown', { ctrlKey: true });

		Object.defineProperty(pressed, 'key', { value: undefined });

		expect(matchesHotkey('mod+k', pressed, false)).toBe(false);
	});

	test.each([
		{ event: { key: 'k', metaKey: true }, keys: 'mod+k', matches: true },
		{ event: { key: 'Escape' }, keys: 'escape', matches: true },
		{ event: { altKey: true, key: 'a' }, keys: 'alt+a', matches: true },
		{ event: { key: 'a' }, keys: 'alt+a', matches: false },
		{ event: { key: 'b', metaKey: true }, keys: 'mod+k', matches: false },
		// the key + closes its hotkey
		{ event: { ctrlKey: true, key: '+' }, keys: 'ctrl++', matches: true },
		{ event: { key: '+' }, keys: '+', matches: true },
		{ event: { key: '+' }, keys: 'ctrl++', matches: false },
		// Option + 1 writes «¡»: the key is the one of the row over the letters
		{
			event: { altKey: true, code: 'Digit1', key: '¡' },
			keys: 'alt+1',
			matches: true,
		},
		{
			event: { altKey: true, code: 'Numpad1', key: '1' },
			keys: 'alt+1',
			matches: false,
		},
		// AltGr is Ctrl + Alt for the browser
		{
			event: { altKey: true, code: 'Digit1', ctrlKey: true, key: '|' },
			keys: 'alt+1',
			matches: false,
		},
	])(
		'says whether $keys matches a key on an Apple system',
		({ event, keys, matches }) => {
			const pressed = new KeyboardEvent('keydown', event);

			expect(matchesHotkey(keys, pressed, true)).toBe(matches);
		},
	);
});
