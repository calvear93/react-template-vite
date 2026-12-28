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
import { mockPopover } from '../../__mocks__/popover.mock.ts';
import {
	closeContextMenu,
	ContextMenuHost,
	type ContextMenuItem,
	showContextMenu,
} from './ContextMenu.tsx';

const renderTarget = (items?: readonly ContextMenuItem[]) => {
	const handlers = { close: vi.fn(), rename: vi.fn(), split: vi.fn() };
	const entries: readonly ContextMenuItem[] = items ?? [
		{
			id: 'rename',
			hint: 'F2',
			icon: 'edit',
			label: 'Rename',
			onSelect: handlers.rename,
		},
		{
			id: 'split',
			disabled: true,
			label: 'Split',
			onSelect: handlers.split,
		},
		{ type: 'separator' },
		{
			label: 'Color',
			type: 'group',
			items: [
				{ id: 'blue', checked: true, label: 'Blue' },
				{ id: 'green', checked: false, label: 'Green' },
			],
		},
		{
			id: 'close',
			label: 'Close',
			onSelect: handlers.close,
			tone: 'danger',
		},
	];

	render(
		<>
			<button
				onContextMenu={(event) =>
					showContextMenu(event, entries, { label: 'Tab actions' })
				}
				type='button'
			>
				Tab
			</button>
			<ContextMenuHost />
		</>,
	);

	const target = screen.getByRole('button', { name: 'Tab' });

	return {
		handlers,
		target,
		open: () => {
			target.focus();

			// whether the menu of the browser was prevented
			return !fireEvent.contextMenu(target, {
				clientX: 40,
				clientY: 60,
			});
		},
	};
};

describe('ContextMenu', () => {
	// hooks
	beforeEach(() => {
		mockPopover();
	});

	afterEach(() => {
		act(closeContextMenu);
		cleanup();
	});

	// tests
	test('opens at the pointer with its items, the focus on the first', () => {
		const { open } = renderTarget();

		expect(screen.queryByRole('menu')).not.toBeInTheDocument();
		expect(open()).toBe(true);

		const menu = screen.getByRole('menu', { name: 'Tab actions' });

		expect(
			within(menu)
				.getAllByRole('menuitem')
				.map((item) => item.textContent),
		).toStrictEqual(['RenameF2', 'Split', 'Close']);
		expect(screen.getByRole('menuitem', { name: /Rename/u })).toHaveFocus();
		// the panel that is placed is the one that holds the menu
		// eslint-disable-next-line testing-library/no-node-access -- the panel is what is placed
		expect(menu.parentElement).toHaveStyle({ left: '40px', top: '62px' });
	});

	test('draws lines, groups and choices with their roles', () => {
		const { open } = renderTarget();

		open();

		expect(screen.getByRole('separator')).toBeInTheDocument();

		const group = screen.getByRole('group', { name: 'Color' });

		expect(
			within(group).getByRole('menuitemcheckbox', { name: 'Blue' }),
		).toBeChecked();
		expect(
			within(group).getByRole('menuitemcheckbox', { name: 'Green' }),
		).not.toBeChecked();
	});

	test('moves with the arrows over the disabled items, and chooses with Enter', async () => {
		const user = userEvent.setup();
		const { handlers, open, target } = renderTarget();

		open();
		await user.keyboard('{ArrowDown}');

		// the disabled one is skipped
		expect(
			screen.getByRole('menuitemcheckbox', { name: 'Blue' }),
		).toHaveFocus();

		await user.keyboard('{Home}{ArrowUp}');

		expect(screen.getByRole('menuitem', { name: 'Close' })).toHaveFocus();

		await user.keyboard('{Enter}');

		expect(handlers.close).toHaveBeenCalledOnce();
		expect(screen.queryByRole('menu')).not.toBeInTheDocument();
		expect(target).toHaveFocus();
	});

	test('a disabled item does nothing and keeps the menu', async () => {
		const user = userEvent.setup();
		const { handlers, open } = renderTarget();

		open();
		await user.click(screen.getByRole('menuitem', { name: 'Split' }));

		expect(handlers.split).not.toHaveBeenCalled();
		expect(screen.getByRole('menu')).toBeInTheDocument();
	});

	test('a click chooses once and closes', async () => {
		const user = userEvent.setup();
		const { handlers, open } = renderTarget();

		open();
		await user.click(screen.getByRole('menuitem', { name: /Rename/u }));

		expect(handlers.rename).toHaveBeenCalledOnce();
		expect(screen.queryByRole('menu')).not.toBeInTheDocument();
	});

	test('Escape closes and gives the focus back', async () => {
		const user = userEvent.setup();
		const { handlers, open, target } = renderTarget();

		open();
		await user.keyboard('{Escape}');

		expect(screen.queryByRole('menu')).not.toBeInTheDocument();
		expect(target).toHaveFocus();
		expect(handlers.rename).not.toHaveBeenCalled();
	});

	test('a press outside, a scroll, a resize and the window left close it', async () => {
		const user = userEvent.setup();
		const { open } = renderTarget();

		open();
		await user.click(document.body);

		expect(screen.queryByRole('menu')).not.toBeInTheDocument();

		for (const event of ['scroll', 'resize', 'blur']) {
			open();

			expect(screen.getByRole('menu')).toBeInTheDocument();

			fireEvent(window, new Event(event));

			expect(screen.queryByRole('menu')).not.toBeInTheDocument();
		}
	});

	test('opens under an element when a key asks for it', () => {
		const { target } = renderTarget();

		vi.spyOn(target, 'getBoundingClientRect').mockReturnValue(
			new DOMRect(100, 50, 80, 20),
		);
		act(() => {
			showContextMenu(target, [{ id: 'one', label: 'One' }]);
		});

		// eslint-disable-next-line testing-library/no-node-access -- the panel is what is placed
		expect(screen.getByRole('menu').parentElement).toHaveStyle({
			left: '100px',
		});
		expect(screen.getByRole('menuitem', { name: 'One' })).toHaveFocus();
	});

	test('an empty list opens nothing, and leaves the menu of the browser', () => {
		const { open } = renderTarget([]);

		expect(open()).toBe(false);
		expect(screen.queryByRole('menu')).not.toBeInTheDocument();
	});

	test('a row shows small choices the arrows across move along', async () => {
		const user = userEvent.setup();
		const choose = vi.fn();
		const { open } = renderTarget([
			{
				label: 'Color',
				type: 'row',
				items: [
					{ id: 'blue', checked: true, label: 'Blue' },
					{ id: 'green', label: 'Green', onSelect: choose },
				],
			},
		]);

		open();

		const row = within(screen.getByRole('group', { name: 'Color' }));
		const blue = row.getByRole('menuitemcheckbox', { name: 'Blue' });
		const green = row.getByRole('menuitemcheckbox', { name: 'Green' });

		expect(blue).toBeChecked();
		expect(green).not.toBeChecked();

		await user.keyboard('{ArrowRight}');

		expect(green).toHaveFocus();

		// past the end, it goes around
		await user.keyboard('{ArrowRight}{ArrowLeft}{Enter}');

		expect(choose).toHaveBeenCalledOnce();
		expect(screen.queryByRole('menu')).not.toBeInTheDocument();
	});

	test('skips the disabled choices of a row, both ways', async () => {
		const user = userEvent.setup();
		const { open } = renderTarget([
			{
				label: 'Color',
				type: 'row',
				items: [
					{ id: 'blue', label: 'Blue' },
					{ id: 'green', disabled: true, label: 'Green' },
					{ id: 'red', label: 'Red' },
					{ id: 'grey', disabled: true, label: 'Grey' },
				],
			},
		]);

		open();

		const choice = (name: string) =>
			screen.getByRole('menuitemcheckbox', { name });

		expect(choice('Blue')).toHaveFocus();

		await user.keyboard('{ArrowRight}');

		expect(choice('Red')).toHaveFocus();

		await user.keyboard('{ArrowRight}');

		expect(choice('Blue')).toHaveFocus();

		await user.keyboard('{ArrowLeft}');

		expect(choice('Red')).toHaveFocus();
	});

	test('moves from a disabled choice to the one next to it', async () => {
		const user = userEvent.setup();
		const { open } = renderTarget([
			{
				label: 'Color',
				type: 'row',
				items: [
					{ id: 'blue', label: 'Blue' },
					{ id: 'red', label: 'Red' },
					{ id: 'green', disabled: true, label: 'Green' },
					{ id: 'grey', label: 'Grey' },
				],
			},
		]);

		open();

		const choice = (name: string) =>
			screen.getByRole('menuitemcheckbox', { name });

		act(() => choice('Green').focus());
		await user.keyboard('{ArrowLeft}');

		expect(choice('Red')).toHaveFocus();

		act(() => choice('Green').focus());
		await user.keyboard('{ArrowRight}');

		expect(choice('Grey')).toHaveFocus();
	});
});
