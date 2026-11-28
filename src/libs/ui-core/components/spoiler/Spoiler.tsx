import {
	type ComponentProps,
	type CSSProperties,
	type ReactNode,
	useId,
} from 'react';
import { type UiTexts } from '../../i18n/en.ts';
import { useTexts } from '../../i18n/texts.hook.ts';
import { cx } from '../../internal/cx.ts';
import { defined } from '../../internal/defined.ts';
import { Button } from '../button/Button.tsx';
import { useSpoiler } from './spoiler.hook.ts';
import styles from './Spoiler.module.css';

/**
 * A long text shown up to a height, with «Show more» to read the rest: a clinical
 * note, a description, the detail of a claim. While the content fits there is no
 * toggle and nothing is clipped. What is clipped stays in the page (assistive
 * technology reads it all, find-in-page finds it), faded at the fold; a keyboard
 * focus that lands under the fold opens it. Controlled with `expanded`, or
 * uncontrolled from `defaultExpanded`.
 *
 * @example
 * ```tsx
 * <Spoiler maxHeight={160}>
 *   <p>{episode.anamnesis}</p>
 * </Spoiler>
 * ```
 *
 * @returns spoiler
 */
export const Spoiler = ({
	children,
	className,
	defaultExpanded = false,
	expanded,
	labels,
	maxHeight = 120,
	onExpandedChange,
	style,
	...props
}: SpoilerProps) => {
	const texts = { ...useTexts().spoiler, ...defined(labels) };
	const boxId = useId();
	const {
		box,
		content,
		fullHeight,
		handleFocus,
		isExpanded,
		isOverflowing,
		setIsExpanded,
	} = useSpoiler({
		defaultExpanded,
		expanded,
		maxHeight,
		onExpandedChange,
	});

	return (
		<div
			className={cx(styles.root, className)}
			data-expanded={isExpanded}
			data-overflowing={isOverflowing ? '' : undefined}
			style={
				{
					...style,
					'--ui-spoiler-full': `${fullHeight}px`,
					'--ui-spoiler-max': `${maxHeight}px`,
				} as CSSProperties
			}
			{...props}
		>
			<div
				className={styles.box}
				id={boxId}
				onFocus={handleFocus}
				ref={box}
			>
				<div ref={content}>{children}</div>
			</div>

			{isOverflowing && (
				<Button
					aria-controls={boxId}
					aria-expanded={isExpanded}
					className={styles.toggle}
					iconEnd={isExpanded ? 'chevron-up' : 'chevron-down'}
					onClick={() => setIsExpanded(!isExpanded)}
					size='sm'
					variant='link'
				>
					{isExpanded ? texts.less : texts.more}
				</Button>
			)}
		</div>
	);
};

export interface SpoilerProps extends Omit<ComponentProps<'div'>, 'children'> {
	children: ReactNode;
	/** Open at first, uncontrolled. */
	defaultExpanded?: boolean;
	/** Open or clipped, controlled. */
	expanded?: boolean;
	/** The texts of the toggle. */
	labels?: Partial<UiTexts['spoiler']>;
	/** The height shown while clipped, in pixels. */
	maxHeight?: number;
	onExpandedChange?: (expanded: boolean) => void;
}
