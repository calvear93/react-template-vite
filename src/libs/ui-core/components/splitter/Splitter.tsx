import {
	type ComponentProps,
	type CSSProperties,
	type ReactNode,
	useId,
	useRef,
} from 'react';
import { useLocale } from '../../format/locale.hook.ts';
import { type UiTexts } from '../../i18n/en.ts';
import { useTexts } from '../../i18n/texts.hook.ts';
import { cx } from '../../internal/cx.ts';
import { defined } from '../../internal/defined.ts';
import { mergeRefs } from '../../internal/merge-refs.ts';
import { useSplitter } from './splitter.hook.ts';
import styles from './Splitter.module.css';

/**
 * Two panes side by side (or one over the other with `vertical`) and a separator
 * between them that resizes them (a slider for assistive technology, named
 * «Resize the panes»): dragged, or with the keys once it has the focus
 * (the arrows by `step`, Home and End to the limits, Enter folds the first pane to
 * its minimum and brings it back). The size is the first pane's share, in percent,
 * between `min` and `max`; with `storageKey` the browser remembers it. Where the
 * Splitter is narrower than 640 px the panes stack and the separator goes.
 *
 * A vertical Splitter needs a height: give it one through `className`.
 *
 * @example
 * ```tsx
 * <Splitter start={<OrdersList />} end={<OrderDetail />} defaultSize={40} storageKey='orders.split' />
 * ```
 *
 * @returns splitter
 */
export const Splitter = ({
	className,
	defaultSize = 50,
	end,
	labels,
	max = 90,
	min = 10,
	onSizeChange,
	orientation = 'horizontal',
	ref,
	size,
	start,
	step = 5,
	storageKey,
	...props
}: SplitterProps) => {
	const id = useId();
	const root = useRef<HTMLDivElement>(null);
	const texts = { ...useTexts().splitter, ...defined(labels) };
	const { locale } = useLocale();
	const splitter = useSplitter({
		defaultSize,
		max,
		min,
		onSizeChange,
		orientation,
		root,
		size,
		step,
		storageKey,
	});

	return (
		<div
			className={cx(styles.root, className)}
			ref={mergeRefs(root, ref)}
			{...props}
		>
			<div
				className={styles.panes}
				data-orientation={orientation}
				style={
					{
						'--ui-splitter-size': splitter.size,
					} as CSSProperties
				}
			>
				<div className={styles.pane} id={`${id}-start`}>
					{start}
				</div>
				<div
					aria-controls={`${id}-start`}
					aria-label={texts.separator}
					aria-orientation={orientation}
					aria-valuemax={max}
					aria-valuemin={min}
					aria-valuenow={splitter.size}
					aria-valuetext={new Intl.NumberFormat(locale, {
						maximumFractionDigits: 0,
						style: 'percent',
					}).format(splitter.size / 100)}
					className={styles.separator}
					onKeyDown={splitter.handleKeyDown}
					onLostPointerCapture={splitter.handlePointerEnd}
					onPointerCancel={splitter.handlePointerEnd}
					onPointerDown={splitter.handlePointerDown}
					onPointerMove={splitter.handlePointerMove}
					onPointerUp={splitter.handlePointerEnd}
					role='slider'
					tabIndex={0}
				/>
				<div className={styles.pane}>{end}</div>
			</div>
		</div>
	);
};

export interface SplitterProps extends Omit<ComponentProps<'div'>, 'children'> {
	/** The second pane. */
	end: ReactNode;
	/** The first pane: the left one (the right one right to left), or the upper one. */
	start: ReactNode;
	/** The share of the first pane at first, in percent. */
	defaultSize?: number;
	/** Replaces some of the texts of the language (`splitter`). */
	labels?: Partial<UiTexts['splitter']>;
	/** The largest share of the first pane, in percent. */
	max?: number;
	/** The smallest share of the first pane, in percent: where Enter folds it. */
	min?: number;
	/** `horizontal`: side by side; `vertical`: one over the other. */
	orientation?: 'horizontal' | 'vertical';
	/** The share of the first pane, in percent. Makes it controlled. */
	size?: number;
	/** How much an arrow moves the separator, in percent. */
	step?: number;
	/** The key the browser remembers the size under (`localStorage`). */
	storageKey?: string;
	onSizeChange?: (size: number) => void;
}
