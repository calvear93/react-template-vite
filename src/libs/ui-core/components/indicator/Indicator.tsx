import { type ComponentProps, type ReactNode } from 'react';
import { useLocale } from '../../format/locale.hook.ts';
import { formatNumber } from '../../format/number.ts';
import { cx } from '../../internal/cx.ts';
import { type Tone } from '../../internal/tone.ts';
import { VisuallyHidden } from '../visually-hidden/VisuallyHidden.tsx';
import styles from './Indicator.module.css';

/** The class of each corner. */
const CORNERS = {
	'bottom-end': 'bottomEnd',
	'bottom-start': 'bottomStart',
	'top-end': 'topEnd',
	'top-start': 'topStart',
} as const;

/**
 * A dot or a count over the corner of what it wraps: an icon, an `Avatar`, a
 * `Button` («3 pending» on the inbox). Without `count` it is a dot. The figure
 * is drawn for the eye only: `label` says what it means to assistive technology,
 * right after the child. On a control, say it in the control's name too
 * («Inbox, 3 pending»): a screen reader that tabs to it hears only its name.
 *
 * Over `max` it shows «99+»; at zero it draws nothing (`showZero` keeps it), nor
 * when `disabled`.
 *
 * @example
 * ```tsx
 * <Indicator count={pending} label={`${pending} pending`}>
 *   <Button variant='ghost' icon='bell' iconOnly>Notifications</Button>
 * </Indicator>
 * <Indicator label='Something new' tone='danger'><Avatar name={name} /></Indicator>
 * ```
 *
 * @returns indicator
 */
export const Indicator = ({
	children,
	className,
	count,
	disabled = false,
	label,
	max = 99,
	position = 'top-end',
	showZero = false,
	tone = 'primary',
	...props
}: IndicatorProps) => {
	const { locale } = useLocale();
	const isShown = !disabled && (count !== 0 || showZero);
	const figure =
		count === undefined
			? ''
			: count > max
				? `${formatNumber(max, locale)}+`
				: formatNumber(count, locale);

	return (
		<span
			className={cx(styles.root, className)}
			data-indicator={
				isShown ? (figure === '' ? 'dot' : 'count') : undefined
			}
			data-position={position}
			{...props}
		>
			{children}
			{isShown && (
				<>
					<span
						aria-hidden
						className={cx(
							styles.badge,
							styles[tone],
							styles[CORNERS[position]],
							figure === '' && styles.dot,
						)}
					>
						{figure}
					</span>
					<VisuallyHidden>{label}</VisuallyHidden>
				</>
			)}
		</span>
	);
};

export interface IndicatorProps extends Omit<
	ComponentProps<'span'>,
	'children'
> {
	/** What it sits on: an icon, an avatar, a button. */
	children: ReactNode;
	/** What the dot or the count means, for assistive technology («3 pending»). */
	label: string;
	/** A figure; without it, a dot. */
	count?: number;
	/** Draws nothing over the child. */
	disabled?: boolean;
	/** The largest figure shown; over it, «99+». */
	max?: number;
	/** The corner it sits on. */
	position?: 'bottom-end' | 'bottom-start' | 'top-end' | 'top-start';
	/** Shows a count of zero instead of nothing. */
	showZero?: boolean;
	/** A tone of the kit, or `primary` (the default): the solid color of the brand. */
	tone?: Tone | 'primary';
}
