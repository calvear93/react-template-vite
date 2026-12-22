import { Toaster } from '#libs/ui-core';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import {
	BreadcrumbExample,
	PaginationExample,
	StepperExample,
} from './trail.examples.tsx';

describe('trail examples', () => {
	// hooks

	beforeEach(() => {
		render(
			<>
				<BreadcrumbExample />
				<StepperExample />
				<PaginationExample />
				<Toaster />
			</>,
		);
	});

	afterEach(cleanup);

	// tests

	test('moves its three paginations together', async () => {
		const pagination = within(
			screen.getByRole('region', { name: 'Pagination' }),
		);

		await userEvent.click(
			pagination.getAllByRole('button', { name: 'Next page' })[0],
		);

		expect(pagination.getByText('Page 6 of 9')).toBeInTheDocument();
	});
});
