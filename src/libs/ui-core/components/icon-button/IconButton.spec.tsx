import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { hintOf } from '../../__mocks__/hint.mock.ts';
import { IconButton } from './IconButton.tsx';

describe(IconButton, () => {
	// hooks
	afterEach(cleanup);

	// tests
	test('is named by its text, which is its hint and is read once', () => {
		render(<IconButton icon='edit'>Edit</IconButton>);

		const button = screen.getByRole('button', { name: 'Edit' });

		expect(button).not.toHaveAttribute('title');
		expect(button).not.toHaveAttribute('aria-describedby');
		expect(hintOf(button)).toBe('Edit');
	});

	test('gives its ref and its props to the button', async () => {
		const ref = createRef<HTMLButtonElement>();
		const onClick = vi.fn();

		render(
			<IconButton icon='trash' onClick={onClick} ref={ref}>
				Delete
			</IconButton>,
		);
		await userEvent.click(screen.getByRole('button'));

		expect(ref.current).toBe(screen.getByRole('button'));
		expect(onClick).toHaveBeenCalledOnce();
	});

	test('is a link with an address', () => {
		render(
			<IconButton href='/orders/1' icon='eye'>
				View the order
			</IconButton>,
		);

		const link = screen.getByRole('link', { name: 'View the order' });

		expect(link).toHaveAttribute('href', '/orders/1');
		expect(hintOf(link)).toBe('View the order');
	});
});
