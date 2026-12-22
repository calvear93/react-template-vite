import { dismissToast, Toaster } from '#libs/ui-core';
import {
	act,
	cleanup,
	fireEvent,
	render,
	screen,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { IdleWarningExample } from './idle.examples.tsx';

describe('idle examples', () => {
	// hooks

	beforeEach(() => {
		render(
			<>
				<IdleWarningExample />
				<Toaster />
			</>,
		);
	});

	afterEach(() => {
		cleanup();
		dismissToast();
		vi.useRealTimers();
		vi.restoreAllMocks();
	});

	// tests

	test('warns before the session ends, and ends it', () => {
		vi.useFakeTimers();
		fireEvent.click(
			screen.getByRole('button', { name: 'Start the demonstration' }),
		);
		act(() => {
			vi.advanceTimersByTime(5000);
		});

		expect(
			screen.getByRole('alertdialog', {
				name: 'Your session is about to expire',
			}),
		).toBeInTheDocument();

		act(() => {
			vi.advanceTimersByTime(15_000);
		});

		expect(
			screen.getByText('Session closed for inactivity (example)'),
		).toBeInTheDocument();
		expect(
			screen.getByRole('button', { name: 'Start the demonstration' }),
		).toBeInTheDocument();
	});
});
