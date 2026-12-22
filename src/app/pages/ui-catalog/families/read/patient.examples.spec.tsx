import { dismissToast, Toaster } from '#libs/ui-core';
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { PatientBannerExample } from './patient.examples.tsx';

const example = (title: string) => screen.getByRole('region', { name: title });

describe('patient examples', () => {
	// hooks

	beforeEach(() => {
		render(
			<>
				<PatientBannerExample />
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

	test('shows a patient with the document to copy and the alerts', () => {
		const banner = within(example('PatientBanner')).getByRole('region', {
			name: 'Patient',
		});

		expect(
			within(banner).getByText('Mary Jane Collins'),
		).toBeInTheDocument();
		expect(
			within(banner).getByRole('button', { name: 'Copy ID' }),
		).toBeInTheDocument();
		expect(
			within(
				within(banner).getByRole('list', { name: 'Clinical alerts' }),
			)
				.getAllByRole('listitem')
				.map((item) => item.textContent),
		).toStrictEqual([
			'Penicillin allergy (High severity)',
			'Contact isolation (Moderate severity)',
			'Fall risk (Moderate severity)',
			'Organ donor',
		]);
	});
});
