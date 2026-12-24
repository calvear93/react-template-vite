import styles from './live-hint.module.css';

/**
 * The class of a Tooltip around a control that has a place in the layout: a block as
 * wide as that place, or as the control when it is narrower.
 *
 * @example
 * ```tsx
 * <Tooltip className={cx(hintFrame(compact), className)} content={text}>…</Tooltip>
 * ```
 *
 * @param isNarrow - the control is as wide as what it shows
 *
 * @returns the class
 */
export const hintFrame = (isNarrow = false): string | undefined =>
	isNarrow ? styles.fit : styles.fill;
