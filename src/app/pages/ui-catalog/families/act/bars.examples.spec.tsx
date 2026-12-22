import { dismissToast, UiProvider } from '#libs/ui-core';
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { ActionBarExample, CountdownExample } from './bars.examples.tsx';

describe('bars examples', () => {
	// hooks

	beforeEach(() => {
		render(
			<UiProvider>
				<CountdownExample />
				<ActionBarExample />
			</UiProvider>,
		);
	});

	afterEach(() => {
		cleanup();
		dismissToast();
	});

	// tests

	test('counts down before the code can be sent again', () => {
		expect(
			within(
				screen.getByRole('region', { name: 'CountdownButton' }),
			).getByRole('button', {
				name: 'Resend in 0:30',
			}),
		).toHaveAttribute('aria-disabled', 'true');
	});

	test('puts the actions of a form in one bar', () => {
		expect(
			within(screen.getByRole('region', { name: 'ActionBar' })).getByRole(
				'group',
				{ name: 'Actions' },
			),
		).toHaveTextContent('Unsaved changes');
	});
});
