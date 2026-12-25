import {
	cleanup,
	fireEvent,
	render,
	screen,
	within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, test } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import {
	ShortcutsDialog,
	type ShortcutsDialogProps,
} from './ShortcutsDialog.tsx';

inChile();

const TITLE = 'Atajos de teclado';
const MENU = [
	{ items: [{ href: '/a', label: 'Uno' }], title: 'Gestión' },
	{
		items: Array.from({ length: 10 }, (_, index) => ({
			href: `/b${index}`,
			label: `Otro ${index}`,
		})),
	},
];

const Page = (props: Partial<ShortcutsDialogProps>) => {
	const [isOpen, setIsOpen] = useState(false);

	return (
		<>
			<input aria-label='Nombre' />
			<ShortcutsDialog
				onOpenChange={setIsOpen}
				open={isOpen}
				{...props}
			/>
		</>
	);
};
const ask = (target: Element = document.body) =>
	fireEvent.keyDown(target, { key: '?', shiftKey: true });
const listed = (name: string) =>
	within(screen.getByRole('list', { name }))
		.getAllByRole('listitem')
		.map((item) => item.textContent);

describe(ShortcutsDialog, () => {
	// hooks
	afterEach(cleanup);

	// tests
	test('opens with «?» and lists the shortcuts of the menu and of the app', async () => {
		render(
			<Page
				items={[{ keys: ['Ctrl', 'K'], label: 'Buscar' }]}
				menu={MENU}
			/>,
		);
		ask();

		expect(screen.getByRole('dialog', { name: TITLE })).toBeInTheDocument();
		// the digits of one key: nine links
		expect(listed('Menú')).toHaveLength(9);
		expect(listed('Menú')[0]).toBe('UnoAlt+1');
		expect(listed('General')).toStrictEqual([
			'BuscarCtrl+K',
			'Ver esta lista?',
		]);

		await userEvent.click(
			screen.getByRole('button', { name: 'Entendido' }),
		);

		expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
	});

	test('names no menu when it has no shortcuts', () => {
		render(<Page />);
		ask();

		expect(
			screen.queryByRole('list', { name: 'Menú' }),
		).not.toBeInTheDocument();
	});

	test('leaves «?» to a field', () => {
		render(<Page />);
		ask(screen.getByRole('textbox'));

		expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
	});
});
