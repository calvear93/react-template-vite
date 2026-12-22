import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, test } from 'vitest';
import { ICON_TILE_COLORS, IconTile } from './IconTile.tsx';

describe(IconTile, () => {
	// hooks
	afterEach(cleanup);

	// tests
	test('is decoration, in the color of the app and small when nothing is asked', () => {
		render(<IconTile className='extra' data-testid='tile' icon='home' />);

		const tile = screen.getByTestId('tile');

		expect(tile).toHaveAttribute('aria-hidden', 'true');
		expect(tile).toHaveAttribute('data-color', 'blue');
		expect(tile).toHaveAttribute('data-size', 'sm');
		expect(tile).toHaveClass('extra');
	});

	test.each(ICON_TILE_COLORS)('takes the color «%s»', (color) => {
		render(<IconTile color={color} data-testid='tile' icon='home' />);

		expect(screen.getByTestId('tile')).toHaveAttribute('data-color', color);
	});
});
