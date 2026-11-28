import {
	type KeyboardEvent,
	type PointerEvent,
	type RefObject,
	useRef,
	useState,
} from 'react';
import { useControllableState } from '../../internal/use-controllable-state.hook.ts';

const clamp = (value: number, min: number, max: number) =>
	Math.min(max, Math.max(min, value));

/** The size kept under a key, if it is one within the limits; none when storage is blocked. */
const readStored = (key: string | undefined, min: number, max: number) => {
	if (!key) return;

	try {
		const stored = Number(localStorage.getItem(key) ?? Number.NaN);

		return Number.isFinite(stored) ? clamp(stored, min, max) : undefined;
	} catch {
		// storage blocked (site data off by policy): the default size
	}
};

const writeStored = (key: string | undefined, size: number) => {
	if (!key) return;

	try {
		localStorage.setItem(key, String(size));
	} catch {
		// storage blocked: the size applies but is not remembered
	}
};

/** Whether the element is in a right-to-left page or part of one. */
const isRtl = (element: Element) =>
	element.closest('[dir]')?.getAttribute('dir') === 'rtl';

/**
 * The behaviour of a Splitter: the size of its first pane (a percentage, its
 * parent's to own or its own, remembered under `storageKey`), and the keys and
 * the drag of its separator.
 *
 * @param options - the limits, the step, the orientation and the size
 *
 * @returns the size, and the handlers of the separator
 */
export const useSplitter = ({
	defaultSize,
	max,
	min,
	onSizeChange,
	orientation,
	root,
	size,
	step,
	storageKey,
}: UseSplitterOptions) => {
	const [initial] = useState(
		() => readStored(storageKey, min, max) ?? defaultSize,
	);
	const [current, setCurrent] = useControllableState({
		defaultValue: initial,
		onChange: onSizeChange,
		value: size,
	});
	const unfolded = useRef(initial);
	const dragging = useRef<number>(undefined);
	const value = clamp(current, min, max);

	const resize = (next: number) => {
		const within = clamp(Math.round(next), min, max);

		if (within === value) return;

		setCurrent(within);
		writeStored(storageKey, within);
	};

	const isVertical = orientation === 'vertical';

	const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
		// in a right-to-left page the first pane is on the right: ← grows it
		const forward = !isVertical && isRtl(event.currentTarget) ? -1 : 1;
		const moves: Record<string, number> = isVertical
			? { ArrowDown: value + step, ArrowUp: value - step }
			: {
					ArrowLeft: value - step * forward,
					ArrowRight: value + step * forward,
				};

		moves.End = max;
		moves.Home = min;

		if (event.key === 'Enter') {
			event.preventDefault();

			// folds the first pane, and brings back the size it had
			if (value > min) {
				unfolded.current = value;
				resize(min);
			} else {
				resize(unfolded.current);
			}

			return;
		}

		if (!(event.key in moves)) return;

		event.preventDefault();
		resize(moves[event.key]);
	};

	const handlePointerDown = (event: PointerEvent<HTMLElement>) => {
		if (event.button !== 0) return;

		event.preventDefault();
		dragging.current = event.pointerId;
		event.currentTarget.setPointerCapture?.(event.pointerId);
	};

	const handlePointerMove = (event: PointerEvent<HTMLElement>) => {
		if (dragging.current !== event.pointerId || !root.current) return;

		const box = root.current.getBoundingClientRect();
		let share = (event.clientX - box.left) / box.width;

		if (isVertical) share = (event.clientY - box.top) / box.height;
		else if (isRtl(event.currentTarget))
			share = (box.right - event.clientX) / box.width;

		resize(share * 100);
	};

	const handlePointerEnd = (event: PointerEvent<HTMLElement>) => {
		if (dragging.current !== event.pointerId) return;

		dragging.current = undefined;
		event.currentTarget.releasePointerCapture?.(event.pointerId);
	};

	return {
		handleKeyDown,
		handlePointerDown,
		handlePointerEnd,
		handlePointerMove,
		size: value,
	};
};

export interface UseSplitterOptions {
	defaultSize: number;
	max: number;
	min: number;
	orientation: 'horizontal' | 'vertical';
	/** The element whose box the drag measures. */
	root: RefObject<HTMLElement | null>;
	step: number;
	size?: number;
	storageKey?: string;
	onSizeChange?: (size: number) => void;
}
