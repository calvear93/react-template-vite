import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import {
	AlertExample,
	InfoNoteExample,
	LoadingOverlayExample,
} from './messages.examples.tsx';

describe('messages examples', () => {
	// hooks

	beforeEach(() => {
		render(
			<>
				<AlertExample />
				<InfoNoteExample />
				<LoadingOverlayExample />
			</>,
		);
	});

	afterEach(cleanup);

	// tests

	test('veils the card while it refreshes', async () => {
		const example = screen.getByRole('region', { name: 'LoadingOverlay' });

		await userEvent.click(
			within(example).getByRole('button', { name: 'Refresh' }),
		);

		expect(within(example).getByRole('status')).toHaveTextContent(
			'Refreshing reports',
		);
	});

	test('closes the warning and brings it back', async () => {
		await userEvent.click(
			screen.getByRole('button', { name: 'Close message' }),
		);

		expect(
			screen.queryByText('2 documents are missing'),
		).not.toBeInTheDocument();

		await userEvent.click(
			screen.getByRole('button', {
				name: 'Show the warning again',
			}),
		);

		expect(screen.getByText('2 documents are missing')).toBeInTheDocument();
	});

	test('announces the error at once, with its support code', () => {
		expect(screen.getByRole('alert')).toHaveTextContent(
			'Support code: 7f3a-91c2-4e0b',
		);
	});
});
