import { Toaster } from '#libs/ui-core';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { TabsExample, TabsVariantsExample } from './tabs.examples.tsx';

describe('tabs examples', () => {
	// hooks

	beforeEach(() => {
		render(
			<>
				<TabsExample />
				<TabsVariantsExample />
				<Toaster />
			</>,
		);
	});

	afterEach(cleanup);

	// tests

	test('changes the view of the controlled tabs', async () => {
		const tabs = within(screen.getByRole('region', { name: 'Tabs' }));

		await userEvent.click(tabs.getByRole('tab', { name: /Documents/u }));

		expect(tabs.getByRole('tabpanel')).toHaveTextContent(
			'No documents yet',
		);

		await userEvent.click(tabs.getByRole('tab', { name: /Reports/u }));

		expect(tabs.getByRole('tabpanel')).toHaveTextContent('1 due soon');
	});
});
