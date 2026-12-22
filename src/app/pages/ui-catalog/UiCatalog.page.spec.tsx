import { createRouter } from '#libs/router';
import { setLocale, UiProvider } from '#libs/ui-core';
import {
	cleanup,
	render,
	screen,
	waitFor,
	within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, test } from 'vitest';
import { RouterLink } from '../../components/atoms/router-link/RouterLink.tsx';
import { AppLayout } from '../../layouts/app/App.layout.tsx';
import { CATALOG_FAMILIES, exampleId } from './catalog.families.ts';
import { UiCatalogPage } from './UiCatalog.page.tsx';

/** The name of Spanish in the language switch: each language is named in itself. */
const SPANISH = 'Español';

const renderAt = (path: string) => {
	const Router = createRouter({
		options: { initialEntries: [path] },
		type: 'memory',
		routes: [
			{
				children: [{ Component: UiCatalogPage, path: 'ui/:family?' }],
				Layout: AppLayout,
			},
		],
	});

	// as in the app: the kit's provider around the router, the page in its layout
	render(
		<UiProvider link={RouterLink}>
			<Router />
		</UiProvider>,
	);
};

/** A family is a lazy module: its first load, in a busy run, can take over a second. */
const LOADS = { timeout: 5000 };

describe(UiCatalogPage, () => {
	const root = document.documentElement;

	// hooks
	afterEach(async () => {
		// back to the defaults: the appearance and the language live on the page, beyond the component
		await userEvent.selectOptions(
			screen.getByRole('combobox', { name: 'Theme' }),
			'auto',
		);
		cleanup();
		setLocale(null);
		delete root.dataset.contrast;
		localStorage.clear();
	});

	// tests
	test('opens on the gallery, each family a link of its own', () => {
		renderAt('/ui');

		const families = within(screen.getByRole('list', { name: 'Families' }));

		expect(
			screen.getByRole('heading', { level: 1, name: 'UI catalog' }),
		).toBeInTheDocument();
		// the specimens are pictures: nothing of them is a link or a button
		expect(
			families
				.getAllByRole('link')
				.map((link) => link.getAttribute('href')),
		).toStrictEqual(CATALOG_FAMILIES.map(({ id }) => `/ui/${id}`));
		expect(families.queryByRole('button')).not.toBeInTheDocument();
		expect(
			screen.getByRole('link', { name: 'UI catalog' }),
		).toHaveAttribute('aria-current', 'page');
	});

	test('shows the gallery for a family there is not', () => {
		renderAt('/ui/nope');

		expect(
			screen.getByRole('list', { name: 'Families' }),
		).toBeInTheDocument();
	});

	test.each(CATALOG_FAMILIES)(
		'draws in $id the examples it declares, in their order, each id once',
		async ({ id, examples, title }) => {
			renderAt(`/ui/${id}`);

			expect(
				screen.getByRole('heading', { level: 1, name: title }),
			).toBeInTheDocument();

			const index = await screen.findByRole(
				'navigation',
				{ name: `Examples of ${title}` },
				LOADS,
			);
			const ids = [
				...document.body.innerHTML.matchAll(/\sid="(?<id>[^"]+)"/gu),
			].map(({ groups }) => groups!.id!);
			const declared = examples.map(exampleId);

			expect(
				within(index)
					.getAllByRole('link')
					.map((link) => link.getAttribute('href')),
			).toStrictEqual(declared.map((example) => `#${example}`));
			expect(ids.filter((each) => declared.includes(each))).toStrictEqual(
				declared,
			);
			expect(new Set(ids).size).toBe(ids.length);

			for (const example of examples)
				expect(
					screen
						.getAllByRole('region', { name: example })
						.map((region) => region.id),
				).toContain(exampleId(example));
		},
	);

	test('goes from a family to the ones next to it', async () => {
		renderAt('/ui/foundations');

		const pager = () =>
			within(screen.getByRole('navigation', { name: 'Other families' }));

		// the first one has none before it
		expect(pager().getAllByRole('link')).toHaveLength(1);

		await userEvent.click(pager().getByRole('link', { name: 'Act' }));

		await expect(
			screen.findByRole('heading', { level: 1, name: 'Act' }),
		).resolves.toBeInTheDocument();
		expect(
			pager()
				.getAllByRole('link')
				.map((link) => link.textContent),
		).toStrictEqual(['Foundations', 'Enter']);
	});

	test('finds an example with the shortcut and takes the focus to it', async () => {
		renderAt('/ui');

		await userEvent.keyboard('{Control>}k{/Control}');
		await userEvent.keyboard('sparkl{Enter}');

		const example = await screen.findByRole(
			'region',
			{ name: 'Sparkline' },
			LOADS,
		);

		expect(
			screen.getByRole('heading', { level: 1, name: 'Analyze' }),
		).toBeInTheDocument();
		await waitFor(() => {
			expect(example).toHaveFocus();
		});
	});

	test('finds an example of the page it is on, once the search has gone', async () => {
		renderAt('/ui/ask');

		const example = await screen.findByRole(
			'region',
			{ name: 'HoverCard' },
			LOADS,
		);

		await userEvent.click(screen.getByRole('button', { name: 'Search' }));
		await userEvent.keyboard('hovercard{Enter}');

		await waitFor(() => {
			expect(example).toHaveFocus();
		});
		expect(screen.getByRole('link', { name: 'HoverCard' })).toHaveAttribute(
			'aria-current',
			'location',
		);
	});

	test.each([
		{ button: /^Search a component/u, path: '/ui' },
		{ button: 'Search', path: '/ui/act' },
	])(
		'opens the search from its button in $path',
		async ({ button, path }) => {
			renderAt(path);

			await userEvent.click(screen.getByRole('button', { name: button }));

			expect(
				within(screen.getByRole('dialog')).getByRole('combobox'),
			).toHaveFocus();
		},
	);

	test('opens the settings of the appearance from its header', async () => {
		renderAt('/ui');

		await userEvent.click(screen.getByRole('button', { name: 'Settings' }));

		expect(
			screen.getByRole('dialog', { name: 'Settings' }),
		).toBeInTheDocument();

		await userEvent.click(screen.getByRole('button', { name: 'Done' }));

		expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
	});

	test('links its logo to the home of the app', () => {
		renderAt('/ui/foundations');

		const logos = screen.getAllByRole('link', { name: 'Home' });

		expect(logos.length).toBeGreaterThan(0);
		expect(logos.every((logo) => logo.getAttribute('href') === '/')).toBe(
			true,
		);
	});

	test('names its switches as one group, in English whatever the language', async () => {
		renderAt('/ui');

		const toolbar = within(
			screen.getByRole('group', { name: 'Appearance and language' }),
		);
		const language = toolbar.getByRole('combobox', { name: 'Language' });

		expect(
			within(language)
				.getAllByRole('option')
				.map((option) => option.textContent),
		).toStrictEqual(['English', SPANISH]);
		expect(language).toHaveDisplayValue('English');

		await userEvent.selectOptions(language, SPANISH);

		expect(language).toHaveDisplayValue(SPANISH);
		expect(
			toolbar.getByRole('combobox', { name: 'Theme' }),
		).toHaveDisplayValue('Automatic');
		expect(
			toolbar.getByRole('checkbox', { name: 'Increase contrast' }),
		).not.toBeChecked();
	});

	test('changes the language of the page: the texts and the formats of the kit, and its lang', async () => {
		renderAt('/ui/analyze');

		const table = within(
			await screen.findByRole('region', {
				name: 'FilterBar, DataTable and Pager',
			}),
		);

		expect(root).toHaveAttribute('lang', 'en');
		expect(table.getByText('02/08/2026')).toBeInTheDocument();

		await userEvent.selectOptions(
			screen.getByRole('combobox', { name: 'Language' }),
			SPANISH,
		);

		expect(root).toHaveAttribute('lang', 'es-CL');
		expect(table.getByText('08-02-2026')).toBeInTheDocument();
		expect(
			screen.getByRole('navigation', { name: 'Menú principal' }),
		).toBeInTheDocument();
	});

	test('goes back to English from the language switch', async () => {
		renderAt('/ui/analyze');

		const language = screen.getByRole('combobox', { name: 'Language' });

		await userEvent.selectOptions(language, SPANISH);
		await userEvent.selectOptions(language, 'English');

		expect(root).toHaveAttribute('lang', 'en');
		expect(
			screen.getByRole('navigation', { name: 'Main menu' }),
		).toBeInTheDocument();
		await expect(
			screen.findByText('Showing 1–10 of 57 reports'),
		).resolves.toBeInTheDocument();
	});

	test('shows as its language one chosen elsewhere, whatever its region', () => {
		setLocale('es');
		renderAt('/ui');

		expect(
			screen.getByRole('combobox', { name: 'Language' }),
		).toHaveDisplayValue(SPANISH);
	});

	test('changes the theme and the contrast of the page', async () => {
		renderAt('/ui');

		await userEvent.selectOptions(
			screen.getByRole('combobox', { name: 'Theme' }),
			'Dark',
		);
		await userEvent.click(
			screen.getByRole('checkbox', { name: 'Increase contrast' }),
		);

		expect(root.dataset.theme).toBe('dark');
		expect(root.dataset.contrast).toBe('more');

		await userEvent.click(
			screen.getByRole('checkbox', { name: 'Increase contrast' }),
		);

		expect(root.dataset.contrast).toBeUndefined();
	});

	test('changes the accent of the page, and back to the one of the app', async () => {
		renderAt('/ui');

		const accent = () => screen.getByRole('combobox', { name: 'Accent' });

		await userEvent.selectOptions(accent(), 'Green');

		expect(root.dataset.accent).toBe('green');

		await userEvent.selectOptions(accent(), 'Blue');

		expect(root.dataset.accent).toBeUndefined();
		expect(accent()).toHaveDisplayValue('Blue');
	});

	test('paints the dark theme in pure black, and back', async () => {
		renderAt('/ui');

		const black = () =>
			screen.getByRole('checkbox', { name: 'Pure black (AMOLED)' });

		await userEvent.selectOptions(
			screen.getByRole('combobox', { name: 'Theme' }),
			'Dark',
		);
		await userEvent.click(black());

		expect(root.dataset.dark).toBe('black');

		await userEvent.click(black());

		expect(root.dataset.dark).toBeUndefined();
		expect(black()).not.toBeChecked();
	});
});
