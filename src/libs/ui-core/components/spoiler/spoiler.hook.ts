import { type FocusEvent, useLayoutEffect, useRef, useState } from 'react';
import { useControllableState } from '../../internal/use-controllable-state.hook.ts';

/**
 * The state of a Spoiler: how tall its content is, whether it overflows the
 * height given, and whether it is open. The height is measured on the box (its
 * `scrollHeight` holds the content even while clipped) every time the content
 * changes size; a focus that lands below the fold opens it, so a keyboard never
 * reaches something it cannot see.
 *
 * @param options - the height to clip at and the open state, controlled or not
 *
 * @returns the refs of the box and its content, the measures and the open state
 */
export const useSpoiler = ({
	defaultOpen,
	maxHeight,
	onOpenChange,
	open,
}: {
	defaultOpen: boolean;
	maxHeight: number;
	open: boolean | undefined;
	onOpenChange?: (open: boolean) => void;
}) => {
	const box = useRef<HTMLDivElement>(null);
	const content = useRef<HTMLDivElement>(null);
	const [fullHeight, setFullHeight] = useState(0);
	const [isOpen, setIsOpen] = useControllableState({
		defaultValue: defaultOpen,
		onChange: onOpenChange,
		value: open,
	});
	// a pixel of slack: fractional sizes round to either side
	const isOverflowing = fullHeight > maxHeight + 1;

	useLayoutEffect(() => {
		const node = box.current;
		const inner = content.current;

		if (!node || !inner) return;

		const measure = () => setFullHeight(node.scrollHeight);

		// measured before the first paint: a long content never shows whole and then folds
		measure();

		if (typeof ResizeObserver !== 'function') return;

		const sizes = new ResizeObserver(measure);

		sizes.observe(inner);

		return () => sizes.disconnect();
	}, []);

	/** A focus under the fold opens the content: what has the focus is in sight. */
	const handleFocus = (event: FocusEvent<HTMLDivElement>) => {
		if (isOpen || !isOverflowing) return;

		const fold =
			event.currentTarget.getBoundingClientRect().top + maxHeight;

		if (event.target.getBoundingClientRect().bottom > fold) setIsOpen(true);
	};

	return {
		box,
		content,
		fullHeight,
		handleFocus,
		isOpen,
		isOverflowing,
		setIsOpen,
	};
};
