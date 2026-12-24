import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type ComponentProps, useState } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import {
	LinkContext,
	type LinkProps,
} from '../../internal/anchor/link.context.ts';
import { type CommandAction } from './command-palette.model.ts';
import { CommandPalette } from './CommandPalette.tsx';

inChile();

const onNew = vi.fn();
const onExport = vi.fn();

const ACTIONS: CommandAction[] = [
	{ id: 'new', icon: 'plus', label: 'Nueva denuncia', onSelect: onNew },
	{
		id: 'workers',
		description: 'Por RUT o nombre',
		group: 'Páginas',
		href: '/workers',
		icon: 'users',
		keywords: ['personas'],
		label: 'Trabajadores',
	},
	{
		id: 'home',
		group: 'Páginas',
		href: '/',
		keywords: ['inicio'],
		label: 'Panel',
	},
	{
		id: 'export',
		disabled: true,
		group: 'Acciones',
		label: 'Exportar',
		onSelect: onExport,
	},
];

const search = () => screen.getByRole('combobox', { name: 'Buscar' });
const options = () =>
	screen.queryAllByRole('option').map((option) => option.textContent);

const Palette = (props: Partial<ComponentProps<typeof CommandPalette>>) => {
	const [open, setOpen] = useState(false);

	return (
		<>
			<button onClick={() => setOpen(true)} type='button'>
				Abrir
			</button>
			<CommandPalette
				actions={ACTIONS}
				onOpenChange={setOpen}
				open={open}
				{...props}
			/>
		</>
	);
};

const press = (init: KeyboardEventInit, target: Element = document.body) =>
	fireEvent.keyDown(target, init);

/** The keys are on this result: the search points at it, and it says so. */
const expectActive = (name: string) => {
	expect(search()).toHaveAttribute('aria-activedescendant');
	expect(screen.getByRole('option', { name, selected: true })).toBeVisible();
};

describe(CommandPalette, () => {
	// hooks
	beforeEach(() => {
		vi.spyOn(navigator, 'platform', 'get').mockReturnValue('Win32');
	});

	afterEach(() => {
		cleanup();
		vi.restoreAllMocks();
		onNew.mockClear();
		onExport.mockClear();
	});

	// tests
	test('opens with Ctrl+K as a dialog with its search, every action listed under its heading', () => {
		render(<Palette />);

		expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

		press({ ctrlKey: true, key: 'k' });

		expect(
			screen.getByRole('dialog', { name: 'Buscar o ir a…' }),
		).toBeInTheDocument();
		expect(search()).toHaveFocus();
		expect(search()).toHaveAttribute('aria-expanded', 'true');
		// the keys start on the first result
		expectActive('Nueva denuncia');
	});

	test('lists every action under its heading, the ones without one first', () => {
		render(<Palette defaultOpen open={undefined} />);

		expect(options()).toStrictEqual([
			'Nueva denuncia',
			'TrabajadoresPor RUT o nombre',
			'Panel',
			'Exportar',
		]);
		expect(
			screen.getByRole('group', { name: 'Páginas' }),
		).toBeInTheDocument();
	});

	test('filters by name, description and keywords, accents and case aside, its matches marked', async () => {
		render(<Palette defaultOpen open={undefined} />);

		await userEvent.type(search(), 'PERSONAS');
		expect(options()).toStrictEqual(['TrabajadoresPor RUT o nombre']);

		await userEvent.clear(search());
		await userEvent.type(search(), 'trabaj');
		expect(
			screen.getByText('Trabaj', { selector: 'mark' }),
		).toBeInTheDocument();
	});

	test('draws what an action leads with in the place of its icon', () => {
		render(
			<CommandPalette
				actions={[
					{
						id: 'ana',
						icon: 'users',
						label: 'Anna Schmidt',
						leading: <b>AS</b>,
					},
				]}
				defaultOpen
			/>,
		);

		const option = screen.getByRole('option');

		expect(option).toHaveTextContent('ASAnna Schmidt');
		expect(option.innerHTML).not.toContain('<svg');
	});

	test('says when nothing matches', async () => {
		render(<Palette defaultOpen open={undefined} />);

		await userEvent.type(search(), 'zzz');

		expect(options()).toStrictEqual([]);
		expect(search()).toHaveAttribute('aria-expanded', 'false');
		expect(screen.getByRole('status')).toHaveTextContent(
			'Sin resultados para «zzz»',
		);
	});

	test('moves with the arrows, skipping what is disabled, and runs an action with Enter, then closes', async () => {
		render(<Palette defaultOpen open={undefined} />);

		await userEvent.keyboard(
			'{ArrowDown}{ArrowDown}{ArrowDown}{ArrowUp}{ArrowUp}{ArrowUp}',
		);
		expectActive('Nueva denuncia');

		await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}');
		expectActive('Panel');

		await userEvent.keyboard('{ArrowUp}{ArrowUp}{Enter}');

		expect(onNew).toHaveBeenCalledOnce();
		expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
	});

	test('goes to the page of a result pressed, through the link of the kit', async () => {
		const visited: string[] = [];
		const RouterLink = ({ children, href, ...props }: LinkProps) => (
			<a
				{...props}
				href={href}
				onClick={(event) => {
					event.preventDefault();
					visited.push(href);
				}}
			>
				{children}
			</a>
		);

		render(
			<LinkContext value={RouterLink}>
				<Palette defaultOpen open={undefined} />
			</LinkContext>,
		);

		await userEvent.click(
			screen.getByRole('option', { name: /Trabajadores/u }),
		);
		expect(visited).toStrictEqual(['/workers']);
		expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

		press({ ctrlKey: true, key: 'k' });
		await userEvent.type(search(), 'inicio{Enter}');
		expect(visited).toStrictEqual(['/workers', '/']);
	});

	test('does nothing with a disabled action', async () => {
		render(<Palette defaultOpen open={undefined} />);

		await userEvent.click(screen.getByRole('option', { name: 'Exportar' }));

		expect(onExport).not.toHaveBeenCalled();
		expect(screen.getByRole('dialog')).toBeInTheDocument();
	});

	test('closes with Escape and with its hotkey again, and starts over when it opens', async () => {
		render(<Palette />);

		await userEvent.click(screen.getByRole('button', { name: 'Abrir' }));
		await userEvent.type(search(), 'zzz{Escape}');
		expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

		press({ ctrlKey: true, key: 'k' });
		expect(search()).toHaveValue('');

		// typing in its search: the shortcut still reaches it
		press({ ctrlKey: true, key: 'k' }, search());
		expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
	});

	test('takes another hotkey, or none', () => {
		const { unmount } = render(<Palette hotkey='mod+p' />);

		press({ ctrlKey: true, key: 'k' });
		expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
		press({ ctrlKey: true, key: 'p' });
		expect(screen.getByRole('dialog')).toBeInTheDocument();

		unmount();
		render(<Palette hotkey={false} />);
		press({ ctrlKey: true, key: 'k' });
		expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
	});

	test('takes the texts given', () => {
		render(
			<Palette
				defaultOpen
				labels={{ search: 'Ir a', title: 'Atajos' }}
				open={undefined}
			/>,
		);

		expect(
			screen.getByRole('dialog', { name: 'Atajos' }),
		).toBeInTheDocument();
		expect(
			screen.getByRole('combobox', { name: 'Ir a' }),
		).toBeInTheDocument();
		expect(screen.getByRole('listbox')).toHaveAccessibleName('Resultados');
	});

	test('says the keys it takes, written as keys', () => {
		render(<Palette defaultOpen open={undefined} />);

		expect(
			screen.getByText('Enter', { selector: 'kbd' }),
		).toBeInTheDocument();
		expect(
			screen.getByText('Esc', { selector: 'kbd' }),
		).toBeInTheDocument();
	});

	test('draws only part of a long list, and reaches any result by the keys or the search', async () => {
		const many: CommandAction[] = Array.from(
			{ length: 600 },
			(_, index) => ({
				id: `a${index}`,
				group: `Grupo ${index % 3}`,
				label: `Acción ${index}`,
			}),
		);

		render(<Palette actions={many} defaultOpen open={undefined} />);

		expect(options().length).toBeLessThan(60);
		expect(
			screen.getByRole('option', { name: 'Acción 0', selected: true }),
		).toHaveAttribute('aria-setsize', '200');

		for (let index = 0; index < 45; index += 1)
			press({ key: 'ArrowDown' }, search());

		// the 46th result of the first group: out of the first rows, drawn because the keys are on it
		expectActive('Acción 135');

		await userEvent.type(search(), 'acción 599');

		expectActive('Acción 599');
	});

	test('moves its one mark with the pointer, never to what is disabled', async () => {
		render(<Palette defaultOpen open={undefined} />);

		await userEvent.hover(screen.getByRole('option', { name: 'Panel' }));
		await userEvent.hover(screen.getByRole('option', { name: 'Exportar' }));

		expectActive('Panel');
		expect(screen.getByRole('listbox')).toHaveAttribute('data-pointed');

		await userEvent.keyboard('{ArrowUp}');

		expect(
			screen.getByRole('option', { name: /^Trabajadores/u }),
		).toHaveAttribute('aria-selected', 'true');
		expect(screen.getByRole('listbox')).not.toHaveAttribute('data-pointed');
	});
});
