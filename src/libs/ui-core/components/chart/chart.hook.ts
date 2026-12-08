import { type KeyboardEvent, useLayoutEffect, useRef, useState } from 'react';

/** The keys that move between the marks, and where each one goes. */
const MOVES: Record<string, (index: number, count: number) => number> = {
	ArrowDown: (index, count) => (index + 1) % count,
	ArrowLeft: (index, count) => (index - 1 + count) % count,
	ArrowRight: (index, count) => (index + 1) % count,
	ArrowUp: (index, count) => (index - 1 + count) % count,
	End: (_, count) => count - 1,
	Home: () => 0,
};

/**
 * The state of a chart: how wide its box is (the drawing takes its width in px,
 * so its text keeps its size) and which mark is shown in the tooltip. The pointer
 * shows the mark it is on; the keyboard reaches the chart with one Tab and moves
 * between its marks with the arrows, Home and End, Escape hiding the tooltip.
 *
 * @param options - how many marks there are, and the width to draw before one is measured
 *
 * @returns the box to measure, its width, the active mark and the handlers
 */
export const useChart = ({
	count,
	width: fallback,
}: {
	count: number;
	width: number;
}) => {
	const box = useRef<HTMLDivElement>(null);
	const [width, setWidth] = useState(fallback);
	const [active, setActive] = useState<number>();
	const [isFocused, setIsFocused] = useState(false);

	useLayoutEffect(() => {
		const node = box.current;

		if (!node) return;

		// a box with no layout (hidden, or a test) keeps the width it had
		const measure = () => {
			if (node.clientWidth > 0) setWidth(node.clientWidth);
		};

		measure();

		if (typeof ResizeObserver !== 'function') return;

		const sizes = new ResizeObserver(measure);

		sizes.observe(node);

		return () => sizes.disconnect();
	}, []);

	const handleKeyDown = (event: KeyboardEvent) => {
		if (event.key === 'Escape' && active !== undefined) {
			event.preventDefault();
			setActive(undefined);

			return;
		}

		const move = MOVES[event.key];

		if (!move || count === 0) return;

		event.preventDefault();
		setActive(move(active ?? -1, count));
	};

	return {
		active,
		box,
		handleKeyDown,
		/** Whether the keyboard is on the chart: what it moves to is said aloud. */
		isFocused,
		width,
		/** The pointer is on a mark. */
		point: (index: number) => setActive(index),
		handleBlur: () => {
			setIsFocused(false);
			setActive(undefined);
		},
		/** The keyboard reaches the chart: its first mark is shown. */
		handleFocus: () => {
			setIsFocused(true);
			if (count > 0 && active === undefined) setActive(0);
		},
		/** The pointer left the drawing: the keyboard keeps its mark. */
		leave: () => {
			if (!isFocused) setActive(undefined);
		},
	};
};
