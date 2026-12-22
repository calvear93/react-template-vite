import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { Loading } from './Loading.tsx';

inChile();

const LABEL = 'Cargando pedidos';
const FIRST = 'Un momento más, seguimos cargando';
const SECOND = 'Está tardando más de lo normal, pero sigue en marcha';
const THIRD = 'Gracias por su paciencia. Puede que la conexión esté lenta';
const HIDDEN = 'aria-hidden';

describe(Loading, () => {
	/** Lets that much of the wait go by. */
	const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

	// hooks
	afterEach(() => {
		cleanup();
		vi.useRealTimers();
	});

	// tests
	test('announces that something is loading, in the language of the page', () => {
		render(<Loading />);

		expect(screen.getByRole('status')).toHaveTextContent('Cargando');
	});

	test('takes the height of its place only when asked', () => {
		const { rerender } = render(<Loading label={LABEL} />);

		expect(screen.getByRole('status')).not.toHaveAttribute('data-fill');

		rerender(<Loading fill='screen' label={LABEL} />);

		expect(screen.getByRole('status')).toHaveAttribute(
			'data-fill',
			'screen',
		);
	});

	test('says the label given and takes a class and a size', () => {
		render(<Loading className='extra' label={LABEL} size='lg' />);

		const loading = screen.getByRole('status');

		expect(loading).toHaveTextContent(LABEL);
		expect(loading).toHaveClass('extra');
		expect(loading).toHaveAttribute('data-size', 'lg');
	});

	test('is drawn as drops, or as the variant asked for', () => {
		const { rerender } = render(<Loading />);
		const drawn = () => screen.getByRole('status').innerHTML;

		expect(drawn()).toContain('data-variant="drops"');

		rerender(<Loading variant='orbits' />);

		expect(drawn()).toContain('data-variant="orbits"');
	});

	test('puts the mark of the app in its orbit, as decoration', () => {
		render(
			<Loading mark={<img alt='' src='/logo.svg' />} variant='lens' />,
		);

		expect(
			screen.getByRole('presentation', { hidden: true }),
		).toHaveAttribute('src', '/logo.svg');
		expect(screen.queryByRole('img')).not.toBeInTheDocument();
	});

	test('keeps its label while the wait is the usual one', async () => {
		vi.useFakeTimers();
		render(<Loading label={LABEL} />);

		await wait(3999);

		expect(screen.getByText(LABEL)).not.toHaveAttribute(HIDDEN);
		expect(screen.queryByText(FIRST)).not.toBeInTheDocument();
	});

	test('changes what it says as the wait grows longer', async () => {
		vi.useFakeTimers();
		render(<Loading label={LABEL} />);

		await wait(4000);

		expect(screen.getByText(FIRST)).not.toHaveAttribute(HIDDEN);

		await wait(6000);

		expect(screen.getByText(SECOND)).not.toHaveAttribute(HIDDEN);

		await wait(10_000);

		expect(screen.getByText(THIRD)).not.toHaveAttribute(HIDDEN);
	});

	test('keeps its last message however long the wait, with nothing left to do', async () => {
		vi.useFakeTimers();
		render(<Loading label={LABEL} />);

		await wait(140_000);
		// the text before it had the time to leave
		await wait(1000);

		expect(screen.getByText(THIRD)).not.toHaveAttribute(HIDDEN);
		expect(screen.getByRole('status')).toHaveTextContent(THIRD);
		expect(screen.queryByText(SECOND)).not.toBeInTheDocument();
		expect(vi.getTimerCount()).toBe(0);
	});

	test('keeps the text it leaves out of what is announced, then takes it out', async () => {
		vi.useFakeTimers();
		render(<Loading label={LABEL} />);

		await wait(4000);

		expect(screen.getByText(LABEL)).toHaveAttribute(HIDDEN, 'true');

		// the text that left is taken out once its transition had the time to end
		await wait(1000);

		expect(screen.queryByText(LABEL)).not.toBeInTheDocument();
	});

	test('says the messages given instead of its own', async () => {
		vi.useFakeTimers();
		render(
			<Loading messages={[{ after: 500, text: 'Leyendo el archivo' }]} />,
		);

		await wait(500);

		expect(screen.getByText('Leyendo el archivo')).not.toHaveAttribute(
			HIDDEN,
		);

		await wait(60_000);

		expect(screen.getByRole('status')).toHaveTextContent(
			'Leyendo el archivo',
		);
		expect(screen.queryByText(FIRST)).not.toBeInTheDocument();
	});

	test('keeps its label with the messages off', async () => {
		vi.useFakeTimers();
		render(<Loading label={LABEL} messages={false} />);

		expect(vi.getTimerCount()).toBe(0);

		await wait(60_000);

		expect(screen.getByText(LABEL)).not.toHaveAttribute(HIDDEN);
	});

	test('follows a label that changes', () => {
		const { rerender } = render(<Loading label={LABEL} />);

		rerender(<Loading label='Cargando clientes' />);

		expect(screen.getByText('Cargando clientes')).not.toHaveAttribute(
			HIDDEN,
		);
		expect(screen.getByText(LABEL)).toHaveAttribute(HIDDEN, 'true');
	});

	test('leaves no timer behind when it goes', async () => {
		vi.useFakeTimers();
		const { unmount } = render(<Loading />);

		await wait(4000);
		unmount();

		expect(vi.getTimerCount()).toBe(0);
	});

	test('still says its text, and how the wait goes, with showLabel off', async () => {
		vi.useFakeTimers();
		render(<Loading label={LABEL} showLabel={false} />);

		expect(screen.getByRole('status')).toHaveTextContent(LABEL);

		await wait(4000);

		expect(screen.getByRole('status')).toHaveTextContent(FIRST);
	});
});
