import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRef } from 'react';
import { afterEach, describe, expect, onTestFinished, test, vi } from 'vitest';
import { takeEscape, usePanelDismiss } from './use-panel-dismiss.hook.ts';

interface PanelProps {
	isOpen: boolean;
	/** Whether Escape gives the focus to the button that opens. */
	refocus?: boolean;
	onClose: () => void;
	/** What `closeOnBlur` answered. */
	onLeave?: (left: boolean) => void;
	/** What `closeOnEscape` answered. */
	onTaken?: (taken: boolean) => void;
}

const Panel = ({
	isOpen,
	onClose,
	onLeave,
	onTaken,
	refocus = false,
}: PanelProps) => {
	const root = useRef<HTMLDivElement>(null);
	const opener = useRef<HTMLButtonElement>(null);
	const dismiss = usePanelDismiss({ close: onClose, isOpen, root });

	return (
		<>
			<div
				onBlur={(event) => {
					const left = dismiss.closeOnBlur(event);

					onLeave?.(left);
				}}
				ref={root}
			>
				<button ref={opener} type='button'>
					Open
				</button>
				<input
					aria-label='Inside'
					onKeyDown={(event) => {
						const taken = refocus
							? dismiss.closeOnEscape(event, opener.current)
							: dismiss.closeOnEscape(event);

						onTaken?.(taken);
					}}
				/>
			</div>
			<button type='button'>Outside</button>
		</>
	);
};

const Taker = ({ onTaken }: { onTaken: (taken: boolean) => void }) => (
	<input
		aria-label='Inside'
		onKeyDown={(event) => onTaken(takeEscape(event))}
	/>
);

/** What is around the panel hears of a key: the dialog it may be in. */
const listenAround = () => {
	const onKeyDown = vi.fn();

	document.addEventListener('keydown', onKeyDown);
	onTestFinished(() => document.removeEventListener('keydown', onKeyDown));

	return onKeyDown;
};

const inside = () => screen.getByRole('textbox', { name: 'Inside' });
const outside = () => screen.getByRole('button', { name: 'Outside' });

describe(takeEscape, () => {
	// hooks
	afterEach(cleanup);

	// tests
	test('takes an Escape: prevented, and not heard by what is around', () => {
		const onAround = listenAround();
		const onTaken = vi.fn();

		render(<Taker onTaken={onTaken} />);

		const wasLetThrough = fireEvent.keyDown(inside(), { key: 'Escape' });

		expect(onTaken).toHaveBeenCalledExactlyOnceWith(true);
		expect(wasLetThrough).toBe(false);
		expect(onAround).not.toHaveBeenCalled();
	});

	test('leaves any other key as it came', () => {
		const onAround = listenAround();
		const onTaken = vi.fn();

		render(<Taker onTaken={onTaken} />);

		const wasLetThrough = fireEvent.keyDown(inside(), { key: 'Enter' });

		expect(onTaken).toHaveBeenCalledExactlyOnceWith(false);
		expect(wasLetThrough).toBe(true);
		expect(onAround).toHaveBeenCalledOnce();
	});
});

describe(usePanelDismiss, () => {
	// hooks
	afterEach(cleanup);

	// tests
	test('closes on Escape, which goes no further, and gives the focus back', async () => {
		const onAround = listenAround();
		const onClose = vi.fn();
		const onTaken = vi.fn();

		render(<Panel isOpen onClose={onClose} onTaken={onTaken} refocus />);

		await userEvent.click(inside());
		await userEvent.keyboard('{Escape}');

		expect(onClose).toHaveBeenCalledOnce();
		expect(onTaken).toHaveBeenLastCalledWith(true);
		expect(onAround).not.toHaveBeenCalled();
		expect(screen.getByRole('button', { name: 'Open' })).toHaveFocus();
	});

	test('leaves the focus where it is when nothing is given to refocus', async () => {
		const onClose = vi.fn();

		render(<Panel isOpen onClose={onClose} />);

		await userEvent.click(inside());
		await userEvent.keyboard('{Escape}');

		expect(onClose).toHaveBeenCalledOnce();
		expect(inside()).toHaveFocus();
	});

	test('takes the Escape of a panel that is closed already: it is still leaving the page', async () => {
		const onAround = listenAround();
		const onClose = vi.fn();

		render(<Panel isOpen={false} onClose={onClose} />);

		// the keyboard alone: a press would be one more thing for the panel to hear
		inside().focus();
		await userEvent.keyboard('{Escape}');

		expect(onClose).toHaveBeenCalledOnce();
		expect(onAround).not.toHaveBeenCalled();
	});

	test('does not close on another key, which is heard around', async () => {
		const onAround = listenAround();
		const onClose = vi.fn();
		const onTaken = vi.fn();

		render(<Panel isOpen onClose={onClose} onTaken={onTaken} />);

		await userEvent.click(inside());
		await userEvent.keyboard('a');

		expect(onClose).not.toHaveBeenCalled();
		expect(onTaken).toHaveBeenLastCalledWith(false);
		expect(onAround).toHaveBeenCalledOnce();
	});

	test('stays open while the focus moves inside', async () => {
		const onClose = vi.fn();
		const onLeave = vi.fn();

		render(<Panel isOpen onClose={onClose} onLeave={onLeave} />);

		await userEvent.click(screen.getByRole('button', { name: 'Open' }));
		await userEvent.tab();

		expect(inside()).toHaveFocus();
		expect(onLeave).toHaveBeenCalledExactlyOnceWith(false);
		expect(onClose).not.toHaveBeenCalled();
	});

	test('closes when the focus leaves', async () => {
		const onClose = vi.fn();
		const onLeave = vi.fn();

		render(<Panel isOpen onClose={onClose} onLeave={onLeave} />);

		await userEvent.click(inside());
		await userEvent.tab();

		expect(outside()).toHaveFocus();
		expect(onLeave).toHaveBeenCalledExactlyOnceWith(true);
		expect(onClose).toHaveBeenCalledOnce();
	});

	test('tells the focus left a closed panel, without closing it again', async () => {
		const onClose = vi.fn();
		const onLeave = vi.fn();

		render(<Panel isOpen={false} onClose={onClose} onLeave={onLeave} />);

		inside().focus();
		await userEvent.tab();

		expect(onLeave).toHaveBeenCalledExactlyOnceWith(true);
		expect(onClose).not.toHaveBeenCalled();
	});

	test('closes on a press outside, and not on one inside', () => {
		const onClose = vi.fn();

		render(<Panel isOpen onClose={onClose} />);

		fireEvent.pointerDown(inside());

		expect(onClose).not.toHaveBeenCalled();

		fireEvent.pointerDown(outside());

		expect(onClose).toHaveBeenCalledOnce();
	});

	test('does not listen to the presses while closed', () => {
		const onClose = vi.fn();
		const { rerender } = render(<Panel isOpen={false} onClose={onClose} />);

		fireEvent.pointerDown(outside());

		expect(onClose).not.toHaveBeenCalled();

		rerender(<Panel isOpen onClose={onClose} />);
		fireEvent.pointerDown(outside());

		expect(onClose).toHaveBeenCalledOnce();
	});
});
