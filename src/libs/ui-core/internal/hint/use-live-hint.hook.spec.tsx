import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, test } from 'vitest';
import { hintOf, isHinted } from '../../__mocks__/hint.mock.ts';
import { Tooltip } from '../../components/tooltip/Tooltip.tsx';
import { useLiveHint } from './use-live-hint.hook.ts';

const said = { text: 'First' };

const Control = () => {
	const hint = useLiveHint(() => said.text);

	return (
		<Tooltip content={hint.text} describes={false} disabled={!hint.isOn}>
			<button type='button' {...hint.handlers}>
				Control
			</button>
		</Tooltip>
	);
};

const control = () => screen.getByRole('button');

describe(useLiveHint, () => {
	// hooks
	afterEach(() => {
		cleanup();
		said.text = 'First';
	});

	// tests
	test('reads the hint each time it is about to show', () => {
		render(<Control />);

		expect(hintOf(control())).toBe('First');

		said.text = 'Second';

		expect(hintOf(control())).toBe('Second');

		said.text = '';

		expect(hintOf(control())).toBe('');
	});

	test('says nothing to a reader: the control already does', () => {
		render(<Control />);

		expect(control()).not.toHaveAttribute('aria-describedby');
	});

	test.each([
		['Enter', false],
		['ArrowDown', false],
		['a', false],
		['Shift', true],
		['Tab', true],
	])('with %s, the hint in sight stays: %s', (key, stays) => {
		render(<Control />);
		fireEvent.focus(control());

		expect(isHinted(control())).toBeTruthy();

		fireEvent.keyDown(control(), { key });

		expect(isHinted(control())).toBe(stays);
	});
});
