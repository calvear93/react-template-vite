import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { mockResizeObserver } from '../../__mocks__/resize-observer.mock.ts';
import { Spoiler } from './Spoiler.tsx';

const NOTE = 'The patient reports low back pain after lifting a box.';
const MORE = 'Show more';
const LESS = 'Show less';

const spoiler = () => screen.getByTestId('spoiler');

/** Gives the content a height (the box is the one element that reads it) and says so. */
const grow = (sizes: ReturnType<typeof mockResizeObserver>, height: number) => {
	vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(
		height,
	);
	act(() => sizes.resize());
};

describe(Spoiler, () => {
	// hooks
	afterEach(() => {
		cleanup();
		vi.restoreAllMocks();
	});

	// tests
	test('shows everything, without a toggle, while the content fits', () => {
		const sizes = mockResizeObserver();

		render(
			<Spoiler data-testid='spoiler'>
				<p>{NOTE}</p>
			</Spoiler>,
		);
		grow(sizes, 80);

		expect(screen.queryByRole('button')).not.toBeInTheDocument();
		expect(spoiler()).not.toHaveAttribute('data-overflowing');
	});

	test('clips a long content, the toggle tied to it', () => {
		const sizes = mockResizeObserver();

		render(
			<Spoiler data-testid='spoiler'>
				<p>{NOTE}</p>
			</Spoiler>,
		);
		grow(sizes, 400);

		const toggle = screen.getByRole('button', { name: MORE });

		expect(toggle).toHaveAttribute('aria-expanded', 'false');
		expect(toggle).toHaveAttribute('aria-controls');
		expect(spoiler()).toHaveAttribute('data-overflowing', '');
		// what is clipped is still there to read
		expect(screen.getByText(NOTE)).toBeInTheDocument();
	});

	test('opens with «Show more» and folds again with «Show less»', async () => {
		const sizes = mockResizeObserver();

		render(
			<Spoiler data-testid='spoiler'>
				<p>{NOTE}</p>
			</Spoiler>,
		);
		grow(sizes, 400);

		await userEvent.click(screen.getByRole('button', { name: MORE }));

		expect(screen.getByRole('button', { name: LESS })).toHaveAttribute(
			'aria-expanded',
			'true',
		);
		expect(spoiler()).toHaveAttribute('data-expanded', 'true');
		expect(spoiler().style.getPropertyValue('--ui-spoiler-full')).toBe(
			'400px',
		);

		await userEvent.click(screen.getByRole('button', { name: LESS }));

		expect(spoiler()).toHaveAttribute('data-expanded', 'false');
	});

	test('clips at the height given', () => {
		const sizes = mockResizeObserver();

		render(
			<Spoiler data-testid='spoiler' maxHeight={300}>
				<p>{NOTE}</p>
			</Spoiler>,
		);
		grow(sizes, 280);

		expect(screen.queryByRole('button')).not.toBeInTheDocument();
		expect(spoiler().style.getPropertyValue('--ui-spoiler-max')).toBe(
			'300px',
		);
	});

	test('is controlled with expanded and onExpandedChange', async () => {
		const sizes = mockResizeObserver();
		const onExpandedChange = vi.fn();

		render(
			<Spoiler expanded={false} onExpandedChange={onExpandedChange}>
				<p>{NOTE}</p>
			</Spoiler>,
		);
		grow(sizes, 400);

		await userEvent.click(screen.getByRole('button', { name: MORE }));

		expect(onExpandedChange).toHaveBeenCalledWith(true);
		// the parent kept it closed
		expect(screen.getByRole('button', { name: MORE })).toHaveAttribute(
			'aria-expanded',
			'false',
		);
	});

	test('starts open with defaultExpanded and takes the texts given', () => {
		const sizes = mockResizeObserver();

		render(
			<Spoiler
				defaultExpanded
				labels={{ less: 'Ocultar', more: undefined }}
			>
				<p>{NOTE}</p>
			</Spoiler>,
		);
		grow(sizes, 400);

		expect(screen.getByRole('button', { name: 'Ocultar' })).toHaveAttribute(
			'aria-expanded',
			'true',
		);
	});

	test('opens when the keyboard reaches what it clips', () => {
		const sizes = mockResizeObserver();

		render(
			<Spoiler data-testid='spoiler'>
				<a href='#top'>Arriba</a>
				<a href='#detail'>See the detail</a>
			</Spoiler>,
		);
		grow(sizes, 400);
		// the box starts at 100, so the fold is at 220; the link to the detail sits at 400
		vi.spyOn(
			HTMLElement.prototype,
			'getBoundingClientRect',
		).mockImplementation(function (this: HTMLElement) {
			return this.textContent === 'See the detail'
				? new DOMRect(0, 400, 60, 20)
				: new DOMRect(0, 100, 300, 120);
		});

		// in sight: nothing changes
		act(() => screen.getByRole('link', { name: 'Arriba' }).focus());

		expect(spoiler()).toHaveAttribute('data-expanded', 'false');

		// under the fold: it opens, and a focus once open changes nothing
		act(() => screen.getByRole('link', { name: 'See the detail' }).focus());
		act(() => screen.getByRole('link', { name: 'Arriba' }).focus());

		expect(spoiler()).toHaveAttribute('data-expanded', 'true');
	});

	test('measures once where there is no ResizeObserver', () => {
		vi.stubGlobal('ResizeObserver', undefined);
		vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(
			400,
		);

		render(
			<Spoiler>
				<p>{NOTE}</p>
			</Spoiler>,
		);

		expect(screen.getByRole('button', { name: MORE })).toBeInTheDocument();

		vi.unstubAllGlobals();
	});

	test('passes its class, style and ref to the root', () => {
		mockResizeObserver();
		const ref = createRef<HTMLDivElement>();

		render(
			<Spoiler
				className='extra'
				data-testid='spoiler'
				ref={ref}
				style={{ marginBlock: '4px' }}
			>
				<p>{NOTE}</p>
			</Spoiler>,
		);

		expect(spoiler()).toHaveClass('extra');
		expect(spoiler()).toHaveStyle({ marginBlock: '4px' });
		expect(spoiler().style.getPropertyValue('--ui-spoiler-max')).toBe(
			'120px',
		);
		expect(ref.current).toBe(spoiler());
	});
});
