import { dismissToast, UiProvider } from '#libs/ui-core';
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { SectionNavExample } from './sections.examples.tsx';

describe('sections examples', () => {
	// hooks

	beforeEach(() => {
		render(
			<UiProvider>
				<SectionNavExample />
			</UiProvider>,
		);
	});

	afterEach(() => {
		cleanup();
		dismissToast();
	});

	// tests

	test('names the sections of a long form with their state', () => {
		expect(
			within(
				screen.getByRole('region', { name: 'SectionNav' }),
			).getByRole('link', {
				name: 'Accident (With errors)',
			}),
		).toHaveAttribute('href', '#flow-accident');
	});
});
