import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { Kbd } from './Kbd.tsx';

/** The platform the browser says it runs on, by either of its two names. */
const runOn = (platform: string, hinted = false) => {
	if (hinted)
		Object.defineProperty(navigator, 'userAgentData', {
			configurable: true,
			value: { platform },
		});
	else vi.spyOn(navigator, 'platform', 'get').mockReturnValue(platform);
};

describe(Kbd, () => {
	// hooks
	afterEach(() => {
		cleanup();
		vi.restoreAllMocks();
		Reflect.deleteProperty(navigator, 'userAgentData');
	});

	// tests
	test('is one key, with the class and ref given', () => {
		const ref = { current: null as HTMLElement | null };

		render(
			<Kbd className='extra' data-testid='key' ref={ref}>
				Esc
			</Kbd>,
		);

		const key = screen.getByTestId('key');

		expect(key.tagName).toBe('KBD');
		expect(key).toHaveTextContent('Esc');
		expect(key).toHaveClass('extra');
		expect(ref.current).toBe(key);
	});

	test('draws a combination as one key per key, joined by «+»', () => {
		runOn('Win32');
		render(<Kbd data-testid='combo' keys={['mod', 'Shift', 'K']} />);

		const combo = screen.getByTestId('combo');

		expect(combo.tagName).toBe('KBD');
		expect(combo).toHaveTextContent('Ctrl+Shift+K');
		for (const key of ['Ctrl', 'Shift', 'K'])
			expect(screen.getByText(key).tagName).toBe('KBD');
	});

	test.each([
		{ hinted: false, platform: 'MacIntel' },
		{ hinted: false, platform: 'iPhone' },
		{ hinted: true, platform: 'macOS' },
	])('says mod as the command key on $platform', ({ hinted, platform }) => {
		runOn(platform, hinted);
		render(<Kbd data-testid='combo' keys={['mod', 'K']} />);

		expect(screen.getByTestId('combo')).toHaveTextContent('⌘Command+K');
		expect(screen.getByText('Command')).toBeInTheDocument();
		// the sign is drawn; its name is what assistive technology reads
		expect(screen.getByText('⌘')).toHaveAttribute('aria-hidden', 'true');
	});

	test('says mod as Ctrl when the browser hints another platform', () => {
		runOn('Windows', true);
		render(<Kbd data-testid='combo' keys={['mod', 'K']} />);

		expect(screen.getByTestId('combo')).toHaveTextContent('Ctrl+K');
	});

	test('takes the names given for mod', () => {
		runOn('Linux x86_64');
		render(
			<Kbd
				data-testid='combo'
				keys={['mod', 'P']}
				labels={{ command: undefined, control: 'Control' }}
			/>,
		);

		expect(screen.getByTestId('combo')).toHaveTextContent('Control+P');
	});

	describe('in Spanish', () => {
		inChile();

		test('names the command key in the language of the page', () => {
			runOn('MacIntel');
			render(<Kbd data-testid='combo' keys={['mod', 'K']} />);

			expect(screen.getByTestId('combo')).toHaveTextContent('⌘Comando+K');
		});
	});
});
