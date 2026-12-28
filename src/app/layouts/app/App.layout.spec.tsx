import { createMemoryRouter, createRouter, RouterProvider } from '#libs/router';
import { UiProvider } from '#libs/ui-core';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
	afterAll,
	afterEach,
	beforeAll,
	describe,
	expect,
	test,
	vi,
} from 'vitest';
import { type AppHelp, help } from '../../app.help.ts';
import { type AppIdentity, identity } from '../../app.identity.ts';
import { AppLayout } from './App.layout.tsx';

// each test declares the help of its application
vi.mock(import('../../app.help.ts'), () => ({ help: {} }));
vi.mock(import('../../app.identity.ts'), () => ({ identity: {} }));

const HELP = 'Help';
const SETTINGS = 'Settings';
const SHORTCUTS = 'Keyboard shortcuts';
const TUTORIALS = 'Start a tutorial';

const loadTutorials: AppHelp['tutorials'] = () =>
	Promise.resolve({
		default: {
			tutorials: [
				{
					id: 'one',
					title: 'The menu',
					steps: [
						{
							route: '/',
							target: 'side-menu',
							text: 'x',
							title: 'The pages',
						},
					],
				},
			],
		},
	});

const renderAt = (path: string, address = path) => {
	const router = createMemoryRouter(
		[{ element: <AppLayout>Any</AppLayout>, path }],
		{ initialEntries: [address] },
	);

	render(
		<UiProvider>
			<RouterProvider router={router} />
		</UiProvider>,
	);
};

const press = (role: string, name: string) =>
	userEvent.click(screen.getByRole(role, { name }));

describe('AppLayout while the next page is on its way', () => {
	afterAll(cleanup);

	test('shows the bar of the navigation', async () => {
		const router = createMemoryRouter([
			{ element: <AppLayout>Home</AppLayout>, path: '/' },
			{
				element: <AppLayout>Slow</AppLayout>,
				path: '/slow',
				loader: () =>
					new Promise<never>(() => {
						// a load that never ends: the navigation stays under way
					}),
			},
		]);

		render(<RouterProvider router={router} />);

		expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();

		void router.navigate('/slow');

		await expect(
			screen.findByRole('progressbar', { name: 'Loading page' }),
		).resolves.toBeInTheDocument();
	});
});

describe(AppLayout, () => {
	// hooks
	beforeAll(() => {
		const Router = createRouter({
			type: 'memory',
			routes: [
				{
					children: [{ Component: () => <h1>Sample page</h1> }],
					Layout: AppLayout,
				},
			],
		});

		render(<Router />);
	});

	afterAll(() => {
		cleanup();
	});

	// tests
	test('frames the page with the name of the app and its environment', async () => {
		await screen.findByRole('heading', { name: 'Sample page' });

		const header = within(screen.getByRole('banner'));

		expect(
			within(screen.getByRole('complementary')).getByText(
				import.meta.env.APP_NAME,
			),
		).toBeVisible();
		expect(header.getByText(import.meta.env.APP_ENV)).toBeVisible();
	});

	test('leads to every page from its menu', () => {
		const menu = within(
			screen.getByRole('navigation', { name: 'Main menu' }),
		);

		expect(menu.getByRole('link', { name: 'Home' })).toHaveAttribute(
			'href',
			'/',
		);
		expect(menu.getByRole('link', { name: 'Detail' })).toHaveAttribute(
			'href',
			'/detail',
		);
		expect(menu.getByRole('link', { name: 'UI catalog' })).toHaveAttribute(
			'href',
			'/ui',
		);
	});

	test('opens the settings of the person from its header', async () => {
		await userEvent.click(screen.getByRole('button', { name: 'Settings' }));

		expect(
			screen.getByRole('dialog', { hidden: true, name: 'Settings' }),
		).toBeInTheDocument();
	});
});

describe('the identity of the application', () => {
	// hooks
	afterEach(() => {
		cleanup();
		delete identity.area;
		delete identity.color;
		delete identity.icon;
	});

	// tests
	test('is its logo while it declares no icon', () => {
		renderAt('/');

		expect(
			screen.getAllByRole('link', { name: 'Home' })[0]?.innerHTML,
		).toContain('<img');
	});

	test('is its icon on a tile of its color, and its area', () => {
		Object.assign(identity, {
			area: 'Operations',
			color: 'teal',
			icon: 'list',
		} satisfies AppIdentity);
		renderAt('/');

		expect(screen.getByRole('complementary').innerHTML).toContain(
			'data-color="teal"',
		);
		expect(screen.getByText('Operations')).toBeVisible();
	});
});

describe('the page shown', () => {
	// hooks
	afterEach(cleanup);

	// tests
	test.each([
		['/', 'Home'],
		['/ui', 'UI catalog'],
		['/ui/read', 'UI catalog'],
	])('at %s is «%s»', (path, name) => {
		renderAt(path);

		expect(
			within(screen.getByRole('banner')).getByText(name),
		).toBeVisible();
	});

	test('has no name out of the menu', () => {
		renderAt('/uikit');

		expect(
			within(screen.getByRole('banner')).queryByText('UI catalog'),
		).not.toBeInTheDocument();
	});
});

describe('the search of the application', () => {
	// hooks
	afterEach(() => {
		cleanup();
		delete help.search;
	});

	// tests
	test('is not offered until it is declared', () => {
		renderAt('/');

		expect(
			screen.queryByRole('button', { name: 'Search' }),
		).not.toBeInTheDocument();
	});

	test('finds the pages of the menu and what the app adds', async () => {
		help.search = { actions: [{ id: 'new', label: 'New order' }] };
		renderAt('/');
		await press('button', 'Search');

		expect(
			screen.getAllByRole('option').map(({ textContent }) => textContent),
		).toStrictEqual(['New order', 'Home', 'Detail', 'UI catalog']);
	});

	test('opens with its keys too', async () => {
		help.search = true;
		renderAt('/');
		await userEvent.keyboard('{Control>}k{/Control}');

		expect(screen.getAllByRole('option')).toHaveLength(3);
	});
});

describe('the help of the application', () => {
	// hooks
	afterEach(() => {
		cleanup();
		delete help.description;
		delete help.shortcuts;
		delete help.tutorials;
	});

	// tests
	test('ends the settings with what the application says of itself, and nothing of the page address', async () => {
		const writeText = vi
			.spyOn(navigator.clipboard, 'writeText')
			.mockResolvedValue();

		help.description = 'To try things';
		renderAt('/people/:id', '/people/ana%20perez');
		await press('button', SETTINGS);

		const last = screen.getAllByRole('tab').at(-1)!;

		expect(last).toHaveTextContent('About');

		await userEvent.click(last);

		expect(screen.getByRole('tabpanel')).toHaveTextContent('To try things');
		expect(screen.getByRole('tabpanel')).toHaveTextContent(
			import.meta.env.APP_VERSION,
		);

		await press('button', 'Copy information');

		const [[report]] = writeText.mock.calls;

		expect(report).toContain('Page: /people/:id');
		expect(report).not.toContain('ana');
	});

	test('is not offered when the application declares none', () => {
		renderAt('/');

		expect(
			screen.queryByRole('button', { name: HELP }),
		).not.toBeInTheDocument();
	});

	test('lists the shortcuts of the menu', async () => {
		help.shortcuts = { menu: true };
		renderAt('/');
		await press('button', HELP);

		expect(
			screen.queryByRole('menuitem', { name: TUTORIALS }),
		).not.toBeInTheDocument();

		await press('menuitem', SHORTCUTS);

		expect(
			within(screen.getByRole('list', { name: 'Menu' }))
				.getAllByRole('listitem')
				.map(({ textContent }) => textContent),
		).toStrictEqual(['HomeAlt+1', 'DetailAlt+2', 'UI catalogAlt+3']);
	});

	test('lists the shortcuts of the app alone when the menu has none', async () => {
		help.shortcuts = { items: [{ keys: ['F2'], label: 'Edit' }] };
		renderAt('/');
		await press('button', HELP);
		await press('menuitem', SHORTCUTS);

		expect(screen.getByText('Edit')).toBeInTheDocument();
		expect(
			screen.queryByRole('list', { name: 'Menu' }),
		).not.toBeInTheDocument();
	});

	test('starts a tutorial', async () => {
		help.tutorials = loadTutorials;
		renderAt('/');
		await press('button', HELP);

		expect(
			screen.queryByRole('menuitem', { name: SHORTCUTS }),
		).not.toBeInTheDocument();

		await press('menuitem', TUTORIALS);
		await userEvent.click(
			await screen.findByRole('button', { name: 'Start' }),
		);

		await expect(
			screen.findByRole(
				'dialog',
				{ name: 'The pages' },
				// happy-dom has no layout: the part is waited for, and said to be missing
				{ timeout: 6000 },
			),
		).resolves.toBeInTheDocument();
	}, 10_000);
});
