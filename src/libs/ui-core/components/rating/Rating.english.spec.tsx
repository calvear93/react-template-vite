import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, test } from 'vitest';
import { Rating } from './Rating.tsx';

describe('Rating in English', () => {
	// hooks
	afterEach(cleanup);

	// tests
	test('names its values and a read-only score in the language', () => {
		render(
			<>
				<Rating legend='Service' />
				<Rating legend='Average' readOnly value={4.3} />
				<Rating legend='None' readOnly />
			</>,
		);

		expect(
			screen.getByRole('radio', { name: '3 of 5' }),
		).toBeInTheDocument();
		expect(
			screen.getByRole('img', { name: '4.3 of 5' }),
		).toBeInTheDocument();
		expect(
			screen.getByRole('img', { name: 'No rating' }),
		).toBeInTheDocument();
	});
});
