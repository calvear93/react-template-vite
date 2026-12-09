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
 * focus that lands under the fold opens it. Controlled with `open`, or
 * uncontrolled from `defaultOpen`.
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
	defaultOpen = false,
	labels,
	maxHeight = 120,
	onOpenChange,
	open,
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
		isOpen,
		isOverflowing,
		setIsOpen,
	} = useSpoiler({
		defaultOpen,
		maxHeight,
		onOpenChange,
		open,
	});

	return (
		<div
			className={cx(styles.root, className)}
			data-open={isOpen}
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
					aria-expanded={isOpen}
					className={styles.toggle}
					iconEnd={isOpen ? 'chevron-up' : 'chevron-down'}
					onClick={() => setIsOpen(!isOpen)}
					size='sm'
					variant='link'
				>
					{isOpen ? texts.less : texts.more}
				</Button>
			)}
		</div>
	);
};

export interface SpoilerProps extends Omit<ComponentProps<'div'>, 'children'> {
	children: ReactNode;
	/** Open at first, uncontrolled. */
	defaultOpen?: boolean;
	/** The texts of the toggle. */
	labels?: Partial<UiTexts['spoiler']>;
	/** The height shown while clipped, in pixels. */
	maxHeight?: number;
	/** Open or clipped, controlled. */
	open?: boolean;
	onOpenChange?: (open: boolean) => void;
}
