import {
	act,
	cleanup,
	fireEvent,
	render,
	screen,
	within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { hintOf } from '../../__mocks__/hint.mock.ts';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { SHELL_FOLDED_STORAGE_KEY } from './app-shell.hook.ts';
import { AppShell, type AppShellProps } from './AppShell.tsx';

inChile();

const MENU: AppShellProps['menu'] = [
	{
		title: 'Gestión',
		items: [
			{ href: '/orders', icon: 'list', label: 'Órdenes' },
			{ current: true, href: '/reports', label: 'Denuncias' },
		],
	},
	{ items: [{ href: '/users', icon: 'users', label: 'Usuarios' }] },
];

const EXPANDED = 'aria-expanded';
const FOLD = 'Plegar el menú';
const UNFOLD = 'Desplegar el menú';

const shell = (props: Partial<AppShellProps> = {}) => (
	<AppShell
		menu={MENU}
		subtitle='Área · Acme'
		title='Mi aplicación'
		{...props}
	>
		<h1>Contenido</h1>
	</AppShell>
);

const menuButton = () => screen.getByRole('button', { name: 'Menú' });
const foldButton = () => screen.getByRole('button', { name: 'Barra lateral' });
const navigation = () =>
	screen.getByRole('navigation', { name: 'Menú principal' });
const link = (name: string) => within(navigation()).getByRole('link', { name });
const texts = (text: string) => screen.getAllByText(text).length;

/** The pointer comes to a link of the menu and rests on it for as long as its hint waits. */
const rest = async (name: string) => {
	await userEvent.hover(link(name));
	act(() => {
		vi.advanceTimersByTime(300);
	});
};

describe(AppShell, () => {
	// hooks
	afterEach(() => {
		cleanup();
		localStorage.clear();
		vi.restoreAllMocks();
		vi.useRealTimers();
	});

	// tests
	test('puts the icon of an item on a tile only when it asks for one', () => {
		render(
			shell({
				menu: [
					{
						items: [
							{
								href: '/a',
								icon: 'list',
								label: 'Con',
								tile: 'orange',
							},
							{ href: '/b', icon: 'users', label: 'Sin' },
						],
					},
				],
			}),
		);

		expect(link('Con').innerHTML).toContain('data-color="orange"');
		expect(link('Sin').innerHTML).not.toContain('data-color');
	});

	test('frames the page: the header, the menu and the content', () => {
		render(
			shell({
				className: 'extra',
				page: 'Denuncias',
				utilities: <span>DEV</span>,
			}),
		);

		const header = within(screen.getByRole('banner'));

		expect(header.getByText('Denuncias')).toBeVisible();
		expect(header.getByText('DEV')).toBeVisible();
		expect(
			within(screen.getByRole('main')).getByRole('heading', {
				name: 'Contenido',
			}),
		).toBeVisible();
		expect(screen.getByRole('complementary')).toContainElement(
			navigation(),
		);
	});

	test('says which app it is at the head of its side bar', () => {
		render(shell());

		const sidebar = within(screen.getByRole('complementary'));

		expect(sidebar.getByText('Mi aplicación')).toBeVisible();
		expect(sidebar.getByText('Área · Acme')).toBeVisible();
	});

	test('has no search unless the app gives one', () => {
		render(shell());

		expect(
			screen.queryByRole('button', { name: 'Buscar' }),
		).not.toBeInTheDocument();
	});

	test('opens the search of the app from its header, and says its keys', async () => {
		const onSearch = vi.fn();

		render(shell({ onSearch }));

		const search = within(screen.getByRole('banner')).getByRole('button', {
			name: 'Buscar',
		});

		expect(search).toHaveAttribute('aria-keyshortcuts', 'Control+K');

		await userEvent.click(search);

		expect(onSearch).toHaveBeenCalledOnce();
	});

	test('puts its side bar before its header: the focus follows what is seen', () => {
		render(shell());

		expect(
			screen
				.getByRole('complementary')
				.compareDocumentPosition(screen.getByRole('banner')),
		).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
	});

	test('lists its menu by sections, each link named and leading somewhere', () => {
		render(shell());

		expect(
			within(navigation()).getByRole('heading', { name: 'Gestión' }),
		).toBeVisible();
		expect(within(navigation()).getAllByRole('heading')).toHaveLength(1);
		expect(link('Órdenes')).toHaveAttribute('href', '/orders');
		expect(link('Usuarios')).toHaveAttribute('href', '/users');
	});

	test('marks the current page when it is told which one', () => {
		render(shell());

		expect(link('Denuncias')).toHaveAttribute('aria-current', 'page');
		expect(link('Órdenes')).not.toHaveAttribute('aria-current');
	});

	test('leads its logo to the home of the application', () => {
		render(
			shell({ home: '/inicio', logo: <img alt='' src='/logo.svg' /> }),
		);

		expect(screen.getByRole('link', { name: 'Inicio' })).toHaveAttribute(
			'href',
			'/inicio',
		);
	});

	test('draws no link home without a logo', () => {
		render(shell());

		expect(
			screen.queryByRole('link', { name: 'Inicio' }),
		).not.toBeInTheDocument();
	});

	test('starts with a link that skips to the content', async () => {
		render(shell());

		await userEvent.tab();

		const skip = screen.getByRole('link', { name: 'Saltar al contenido' });

		expect(skip).toHaveFocus();
		expect(skip).toHaveAttribute('href', `#${screen.getByRole('main').id}`);

		await userEvent.keyboard('{Enter}');

		expect(screen.getByRole('main')).toHaveFocus();
		expect(globalThis.location.hash).toBe('');
	});

	test('folds its side bar to icons', async () => {
		const { unmount } = render(shell());

		// one name whatever its state: the state is what changes
		expect(foldButton()).toHaveAttribute(EXPANDED, 'true');
		expect(hintOf(foldButton())).toBe(FOLD);

		await userEvent.click(foldButton());

		expect(foldButton()).toHaveAttribute(EXPANDED, 'false');
		expect(hintOf(foldButton())).toBe(UNFOLD);
		// folded, each link keeps its name
		expect(link('Órdenes')).toBeInTheDocument();

		unmount();
	});

	test('moves only while it folds or unfolds, never as it opens', async () => {
		localStorage.setItem(SHELL_FOLDED_STORAGE_KEY, 'true');
		render(shell());

		const moving = () => document.body.innerHTML.includes('data-moving');

		expect(moving()).toBeFalsy();

		await userEvent.click(foldButton());

		expect(moving()).toBeTruthy();

		// something the page holds ended its own animation: the page is still on its way
		fireEvent.animationEnd(screen.getByText('Contenido'));

		expect(moving()).toBeTruthy();

		fireEvent.animationEnd(screen.getByRole('main'));

		expect(moving()).toBeFalsy();
	});

	test('remembers its side bar folded', async () => {
		const { unmount } = render(shell());

		await userEvent.click(foldButton());

		expect(localStorage.getItem(SHELL_FOLDED_STORAGE_KEY)).toBe('true');

		unmount();
		render(shell());

		expect(foldButton()).toHaveAttribute(EXPANDED, 'false');
	});

	test('unfolds again', async () => {
		localStorage.setItem(SHELL_FOLDED_STORAGE_KEY, 'true');
		render(shell());

		await userEvent.click(foldButton());

		expect(foldButton()).toHaveAttribute(EXPANDED, 'true');
		expect(localStorage.getItem(SHELL_FOLDED_STORAGE_KEY)).toBe('false');
	});

	test('folds without remembering when the storage is blocked', async () => {
		const blocked = () => {
			throw new DOMException('blocked', 'SecurityError');
		};

		vi.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked);
		vi.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked);
		render(shell());

		await userEvent.click(foldButton());

		expect(foldButton()).toHaveAttribute(EXPANDED, 'false');
	});

	test('shows the name of a folded link on focus and on hover, without saying it twice', async () => {
		vi.useFakeTimers({ shouldAdvanceTime: true });
		localStorage.setItem(SHELL_FOLDED_STORAGE_KEY, 'true');
		render(shell());

		expect(texts('Usuarios')).toBe(1);

		act(() => link('Usuarios').focus());

		expect(texts('Usuarios')).toBe(2);
		expect(link('Usuarios')).not.toHaveAttribute('aria-describedby');

		await rest('Órdenes');

		expect(texts('Órdenes')).toBe(2);
	});

	test('shows no hint while its links have their names in sight', async () => {
		vi.useFakeTimers({ shouldAdvanceTime: true });
		render(shell());

		await rest('Usuarios');
		act(() => link('Órdenes').focus());

		expect(texts('Usuarios')).toBe(1);
		expect(texts('Órdenes')).toBe(1);
	});

	test('opens its menu over the page from the header, the focus on its first link', async () => {
		render(shell());

		expect(menuButton()).toHaveAttribute(EXPANDED, 'false');
		expect(menuButton()).toHaveAttribute(
			'aria-controls',
			screen.getByRole('complementary').id,
		);

		await userEvent.click(menuButton());

		expect(menuButton()).toHaveAttribute(EXPANDED, 'true');
		expect(link('Órdenes')).toHaveFocus();
	});

	test('leaves the rest of the page inert while its menu is open', async () => {
		render(shell());

		const rest = [
			screen.getByRole('banner'),
			screen.getByRole('main'),
			screen.getByRole('link', { name: 'Saltar al contenido' }),
		];

		expect(rest.some((node) => node.inert)).toBe(false);

		await userEvent.click(menuButton());

		expect(rest.every((node) => node.inert)).toBe(true);
		expect(screen.getByRole('complementary').inert).toBe(false);

		await userEvent.keyboard('{Escape}');

		expect(rest.some((node) => node.inert)).toBe(false);
	});

	test('closes its menu with Escape, the focus back on its button', async () => {
		render(shell());

		await userEvent.click(menuButton());
		await userEvent.keyboard('{Escape}');

		expect(menuButton()).toHaveAttribute(EXPANDED, 'false');
		expect(menuButton()).toHaveFocus();
	});

	test('leaves alone an Escape that something else already took', async () => {
		render(shell());

		await userEvent.click(menuButton());
		link('Órdenes').addEventListener('keydown', (event) =>
			event.preventDefault(),
		);
		await userEvent.keyboard('{Escape}');

		expect(menuButton()).toHaveAttribute(EXPANDED, 'true');
	});

	test('closes its menu from its own button, the focus back on the one that opened it', async () => {
		render(shell());

		await userEvent.click(menuButton());
		await userEvent.click(
			screen.getByRole('button', { name: 'Cerrar el menú' }),
		);

		expect(menuButton()).toHaveAttribute(EXPANDED, 'false');
		expect(menuButton()).toHaveFocus();
	});

	test('keeps its menu open on a press inside of it and closes it on one outside', async () => {
		render(shell());

		await userEvent.click(menuButton());
		await userEvent.click(screen.getByRole('heading', { name: 'Gestión' }));

		expect(menuButton()).toHaveAttribute(EXPANDED, 'true');

		await userEvent.click(
			screen.getByRole('heading', { name: 'Contenido' }),
		);

		expect(menuButton()).toHaveAttribute(EXPANDED, 'false');
	});

	test('closes its menu when the window grows wide: the side bar is in the page again', async () => {
		const listeners: (() => void)[] = [];
		const wide = { matches: false };

		vi.spyOn(globalThis, 'matchMedia').mockImplementation(
			(media) =>
				({
					media,
					removeEventListener: vi.fn(),
					addEventListener: (_: string, listener: () => void) =>
						listeners.push(listener),
					get matches() {
						return wide.matches;
					},
				}) as unknown as MediaQueryList,
		);
		render(shell());
		await userEvent.click(menuButton());

		// a change that leaves the window narrow keeps the panel
		act(() => {
			for (const listener of listeners) listener();
		});

		expect(menuButton()).toHaveAttribute(EXPANDED, 'true');

		wide.matches = true;
		act(() => {
			for (const listener of listeners) listener();
		});

		expect(menuButton()).toHaveAttribute(EXPANDED, 'false');
	});

	test('closes its menu when one of its links is followed', async () => {
		render(shell());

		await userEvent.click(menuButton());
		link('Usuarios').addEventListener('click', (event) =>
			event.preventDefault(),
		);
		await userEvent.click(link('Usuarios'));

		expect(menuButton()).toHaveAttribute(EXPANDED, 'false');
	});

	test('starts a new page at its top, the focus on its content and the menu closed', async () => {
		const scrollTo = vi
			.spyOn(HTMLElement.prototype, 'scrollTo')
			.mockImplementation(vi.fn());
		const { rerender } = render(shell({ pageKey: '/orders' }));

		expect(document.body).toHaveFocus();
		expect(scrollTo).not.toHaveBeenCalled();

		await userEvent.click(menuButton());
		rerender(shell({ pageKey: '/users' }));

		expect(screen.getByRole('main')).toHaveFocus();
		expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ top: 0 });
		expect(menuButton()).toHaveAttribute(EXPANDED, 'false');
	});

	test('takes other texts', () => {
		render(
			shell({
				subtitle: undefined,
				labels: {
					menu: 'Menu',
					navigation: 'Main menu',
					sidebar: 'Side bar',
					skip: 'Skip',
				},
			}),
		);

		expect(screen.getByRole('button', { name: 'Menu' })).toBeVisible();
		expect(screen.getByRole('button', { name: 'Side bar' })).toBeVisible();
		expect(
			screen.getByRole('navigation', { name: 'Main menu' }),
		).toBeVisible();
		expect(screen.getByRole('link', { name: 'Skip' })).toBeInTheDocument();
		expect(screen.queryByText('Área · Acme')).not.toBeInTheDocument();
	});

	describe('with shortcuts', () => {
		const altDigit = (digit: number, target: Element = document.body) =>
			fireEvent.keyDown(target, {
				altKey: true,
				code: `Digit${digit}`,
				key: String(digit),
			});
		const alt = (type: 'keyDown' | 'keyUp') =>
			fireEvent[type](document.body, {
				altKey: type === 'keyDown',
				key: 'Alt',
			});
		const follows = () => {
			const onClick = vi.fn((event: Event) => event.preventDefault());

			for (const one of within(navigation()).getAllByRole('link'))
				one.addEventListener('click', onClick);

			return () =>
				onClick.mock.calls.map(([{ currentTarget }]) => currentTarget);
		};
		const areNumbersShown = (container: HTMLElement) =>
			container.firstElementChild?.hasAttribute('data-shortcuts');

		test('has none unless the app asks for them', () => {
			render(shell());

			const followed = follows();

			altDigit(1);

			expect(followed()).toHaveLength(0);
			expect(link('Órdenes')).not.toHaveAttribute('aria-keyshortcuts');
		});

		test('follows the link in that place, also while typing', () => {
			render(
				<>
					<input />
					{shell({ shortcuts: true })}
				</>,
			);

			const followed = follows();

			// fireEvent says false when the default was prevented
			expect(altDigit(3, screen.getByRole('textbox'))).toBe(false);
			expect(followed()).toHaveLength(1);
			// nothing in that place: the key is left to the browser
			expect(altDigit(4)).toBe(true);
			expect(link('Usuarios')).toHaveAttribute(
				'aria-keyshortcuts',
				'Alt+3',
			);
		});

		test('does nothing over a dialog', () => {
			render(
				<>
					<dialog open>Ficha</dialog>
					{shell({ shortcuts: true })}
				</>,
			);

			const followed = follows();

			altDigit(1);

			expect(followed()).toHaveLength(0);
		});

		describe('while Alt is held', () => {
			const hold = () => {
				alt('keyDown');
				act(() => {
					vi.advanceTimersByTime(300);
				});
			};

			// hooks
			beforeEach(() => {
				vi.useFakeTimers();
			});

			afterEach(() => {
				vi.useRealTimers();
			});

			// tests
			test('shows the numbers, and then keeps its release from the browser', () => {
				const { container } = render(shell({ shortcuts: true }));

				hold();

				expect(areNumbersShown(container)).toBe(true);
				expect(alt('keyUp')).toBe(false);
				expect(areNumbersShown(container)).toBe(false);
			});

			test('leaves a tap to the browser', () => {
				const { container } = render(shell({ shortcuts: true }));

				alt('keyDown');

				expect(alt('keyUp')).toBe(true);

				act(() => {
					vi.advanceTimersByTime(1000);
				});

				expect(areNumbersShown(container)).toBe(false);
			});

			test('takes a number pressed at once for a use', () => {
				render(shell({ shortcuts: true }));
				follows();
				alt('keyDown');
				altDigit(1);

				expect(alt('keyUp')).toBe(false);
			});

			test('hides them when the window loses the focus', () => {
				const { container } = render(shell({ shortcuts: true }));

				hold();
				fireEvent.blur(window);

				expect(areNumbersShown(container)).toBe(false);
			});
		});
	});
});
