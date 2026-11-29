import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, test } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { Spinner } from './Spinner.tsx';
import { SPINNER_SIZES, SPINNER_VARIANTS } from './spinner.variants.ts';

inChile();

describe(Spinner, () => {
	// hooks
	afterEach(cleanup);

	// tests
	test('announces that something is loading', () => {
		render(<Spinner />);

		expect(screen.getByRole('status')).toHaveTextContent('Cargando');
	});

	test.each([
		{ showLabel: false },
		{ showLabel: true },
		{ block: true, showLabel: true },
	])('says the label given ($showLabel, $block)', (props) => {
		render(
			<Spinner className='extra' label='Cargando pedidos' {...props} />,
		);

		const spinner = screen.getByRole('status');

		expect(spinner).toHaveTextContent('Cargando pedidos');
		expect(spinner).toHaveClass('extra');
	});

	test('is the pulse of the kit, small and in the tones of the app, when nothing is asked', () => {
		render(<Spinner />);

		const spinner = screen.getByRole('status');

		expect(spinner).toHaveAttribute('data-variant', 'pulse');
		expect(spinner).toHaveAttribute('data-size', 'sm');
		expect(spinner).toHaveAttribute('data-tone', 'brand');
	});

	test.each(SPINNER_VARIANTS)('draws the variant «%s»', (variant) => {
		render(<Spinner variant={variant} />);

		expect(screen.getByRole('status')).toHaveAttribute(
			'data-variant',
			variant,
		);
	});

	test.each(SPINNER_SIZES)('takes the size «%s»', (size) => {
		render(<Spinner size={size} />);

		expect(screen.getByRole('status')).toHaveAttribute('data-size', size);
	});

	test('draws in the color of the text when asked, for a surface of a color', () => {
		render(<Spinner tone='current' />);

		expect(screen.getByRole('status')).toHaveAttribute(
			'data-tone',
			'current',
		);
	});
});
