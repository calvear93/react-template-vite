import { dismissToast, Toaster } from '#libs/ui-core';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { SignaturePadExample } from './signature.examples.tsx';

describe('signature examples', () => {
	// hooks

	beforeEach(() => {
		render(
			<>
				<SignaturePadExample />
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

	test('asks for the signature before saving the consent', () => {
		fireEvent.click(
			screen.getByRole('button', { name: 'Save the consent' }),
		);

		expect(
			screen.getByRole('group', { name: /Signature of the patient/u }),
		).toHaveAccessibleDescription(
			'The signature of the patient is missing: draw it or type the name.',
		);
	});

	test('saves the consent once the name is typed as the signature', () => {
		fireEvent.click(screen.getByRole('radio', { name: 'Type' }));
		fireEvent.change(
			screen.getByRole('textbox', {
				name: 'Type your name as the signature',
			}),
			{ target: { value: 'Mary Jane Collins' } },
		);
		fireEvent.click(
			screen.getByRole('button', { name: 'Save the consent' }),
		);

		expect(
			screen.getByText('Signature saved (example)'),
		).toBeInTheDocument();
	});
});
