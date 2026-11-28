import { act, cleanup, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, describe, expect, test } from 'vitest';
import { mockAnimations } from '../../__mocks__/animations.mock.ts';
import { LoadingOverlay } from './LoadingOverlay.tsx';

const content = () => screen.getByRole('button', { name: 'Edit' });

describe(LoadingOverlay, () => {
	// hooks
	afterEach(cleanup);

	// tests
	test('shows its content as it is while not loading', () => {
		render(
			<LoadingOverlay data-testid='area' visible={false}>
				<button type='button'>Edit</button>
			</LoadingOverlay>,
		);

		expect(screen.queryByRole('status')).not.toBeInTheDocument();
		expect(screen.getByTestId('area')).not.toHaveAttribute('aria-busy');
		expect(content().matches('[inert] *')).toBe(false);
	});

	test('says it is loading and keeps its content out of reach while visible', () => {
		render(
			<LoadingOverlay data-testid='area' visible>
				<button type='button'>Edit</button>
			</LoadingOverlay>,
		);

		expect(screen.getByRole('status')).toHaveTextContent('Loading');
		expect(screen.getByTestId('area')).toHaveAttribute('aria-busy', 'true');
		// the content stays in the page, under the veil, and cannot be reached
		expect(content().matches('[inert] *')).toBe(true);
	});

	test('says what is loading', () => {
		render(
			<LoadingOverlay label='Refreshing reports' visible>
				<p>Lista</p>
			</LoadingOverlay>,
		);

		expect(screen.getByRole('status')).toHaveTextContent(
			'Refreshing reports',
		);
	});

	test('keeps the veil until its way out ends', async () => {
		const animations = mockAnimations();
		const { rerender } = render(
			<LoadingOverlay visible>
				<button type='button'>Edit</button>
			</LoadingOverlay>,
		);

		rerender(
			<LoadingOverlay visible={false}>
				<button type='button'>Edit</button>
			</LoadingOverlay>,
		);

		// leaving: the content is back in reach at once, the veil fades, unsaid
		expect(content().matches('[inert] *')).toBe(false);
		expect(screen.queryByRole('status')).not.toBeInTheDocument();
		expect(
			screen
				.getByRole('status', { hidden: true })
				.matches('[data-leaving][aria-hidden="true"] *'),
		).toBe(true);

		await act(() => animations.finish());

		expect(screen.queryByRole('status')).not.toBeInTheDocument();
	});

	test('passes its class and its ref to the root', () => {
		const ref = createRef<HTMLDivElement>();

		render(
			<LoadingOverlay
				className='extra'
				data-testid='area'
				ref={ref}
				visible={false}
			>
				content
			</LoadingOverlay>,
		);

		expect(screen.getByTestId('area')).toHaveClass('extra');
		expect(ref.current).toBe(screen.getByTestId('area'));
	});
});
