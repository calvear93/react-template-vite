import { Toaster } from '#libs/ui-core';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { PopoverExample, TooltipExample } from './hints.examples.tsx';

describe('hints examples', () => {
	// hooks

	beforeEach(() => {
		render(
			<>
				<PopoverExample />
				<TooltipExample />
				<Toaster />
			</>,
		);
	});

	afterEach(cleanup);

	// tests

	test('describes a control with its tooltip', () => {
		expect(
			screen.getByRole('button', { name: 'Download certificate' }),
		).toHaveAccessibleDescription('It downloads as a PDF');
	});

	test('opens the filters in a popover, the focus on its field', async () => {
		const example = within(screen.getByRole('region', { name: 'Popover' }));

		await userEvent.click(example.getByRole('button', { name: 'Filters' }));

		expect(example.getByRole('dialog', { name: 'Filters' })).toBeVisible();
		expect(
			example.getByRole('textbox', { name: 'Reference' }),
		).toHaveFocus();

		await userEvent.keyboard('{Escape}');

		expect(example.queryByRole('dialog')).not.toBeInTheDocument();
	});
});
