import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { ColorPicker, type HexColor } from './ColorPicker.tsx';

const renderPicker = (start: HexColor = '#ff0000') => {
	const told = vi.fn<(value: HexColor) => void>();

	const Host = () => {
		const [value, setValue] = useState(start);

		return (
			<ColorPicker
				aria-label='Color'
				onValueChange={(next) => {
					told(next);
					setValue(next);
				}}
				recent={['#123456']}
				swatches={['#00ff00', '#0000ff']}
				value={value}
			/>
		);
	};

	render(<Host />);

	return told;
};

const area = () =>
	screen.getAllByRole('slider').find((node) => node.tagName === 'DIV')!;
const hue = () =>
	screen.getAllByRole('slider').find((node) => node.tagName === 'INPUT')!;

describe(ColorPicker, () => {
	// hooks
	afterEach(cleanup);

	// tests
	test('takes a colour at hand, and one used before', async () => {
		const told = renderPicker();

		await userEvent.click(screen.getByRole('button', { name: '#0000ff' }));

		expect(told).toHaveBeenLastCalledWith('#0000ff');
		expect(screen.getByRole('textbox')).toHaveValue('#0000ff');

		await userEvent.click(screen.getByRole('button', { name: '#123456' }));

		expect(told).toHaveBeenLastCalledWith('#123456');
	});

	test('the arrows move in the area, and stop at its edge', () => {
		const told = renderPicker();

		fireEvent.keyDown(area(), { key: 'ArrowDown', shiftKey: true });

		expect(told).toHaveBeenLastCalledWith('#e60000');

		fireEvent.keyDown(area(), { key: 'ArrowRight' });

		expect(told).toHaveBeenCalledOnce();
	});

	test('a grey keeps the hue it had', () => {
		const told = renderPicker('#0000ff');

		for (let step = 0; step < 10; step += 1)
			fireEvent.keyDown(area(), { key: 'ArrowLeft', shiftKey: true });

		expect(told).toHaveBeenLastCalledWith('#ffffff');
		expect(hue()).toHaveValue('240');
	});

	test('the bar changes the hue', () => {
		const told = renderPicker();

		fireEvent.change(hue(), { target: { value: '120' } });

		expect(told).toHaveBeenLastCalledWith('#00ff00');
	});

	test('its code is told once it is one', async () => {
		const told = renderPicker();
		const code = screen.getByRole('textbox');

		await userEvent.clear(code);

		expect(code).toBeInvalid();

		await userEvent.type(code, '#1a2');

		expect(code).toBeValid();
		expect(code).toHaveValue('#1a2');
		expect(told).toHaveBeenCalledExactlyOnceWith('#11aa22');
	});
});
