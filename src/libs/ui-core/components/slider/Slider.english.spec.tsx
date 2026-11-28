import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, test } from 'vitest';
import { Slider } from './Slider.tsx';

describe('Slider in English', () => {
	// hooks
	afterEach(cleanup);

	// tests
	test('says its value as the language writes a number', () => {
		render(
			<Slider
				aria-label='Budget'
				defaultValue={1500.5}
				max={5000}
				showValue
				step={0.5}
			/>,
		);

		expect(screen.getByRole('slider', { name: 'Budget' })).toHaveAttribute(
			'aria-valuetext',
			'1,500.5',
		);
	});
});
