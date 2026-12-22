import { type CSSProperties, type ReactNode, useId } from 'react';
import { type SpinnerVariant } from '../../components/spinner/spinner.variants.ts';
import { cx } from '../cx.ts';
import styles from './LoaderMark.module.css';

const SPOKES = Array.from({ length: 8 }, (_, index) => index);

const Spokes = () =>
	SPOKES.map((index) => (
		<span
			className={styles.spoke}
			key={index}
			style={{ '--ui-loader-index': index } as CSSProperties}
		/>
	));

const Orbit = () => (
	<span className={styles.orbit}>
		<span className={styles.tilt}>
			<span className={styles.light} />
		</span>
	</span>
);

const Orbits = () => (
	<>
		<Orbit />
		<Orbit />
		<span className={styles.nucleus} />
	</>
);

const Squircle = () => (
	<span className={styles.outline}>
		<span className={styles.light} />
	</span>
);

/* the stylesheet blurs the two drops; this filter hardens the result */
const Drops = () => {
	const id = useId();

	return (
		<>
			<svg
				className={styles.filter}
				focusable='false'
				height='0'
				width='0'
			>
				<filter
					colorInterpolationFilters='sRGB'
					height='160%'
					id={id}
					width='160%'
					x='-30%'
					y='-30%'
				>
					<feColorMatrix values='1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 20 -8' />
				</filter>
			</svg>
			<span
				className={styles.melt}
				style={{ '--ui-loader-harden': `url(#${id})` } as CSSProperties}
			>
				<span className={styles.pair}>
					<span className={styles.drop} />
					<span className={styles.drop} />
				</span>
			</span>
		</>
	);
};

const Core = () => (
	<>
		<span className={styles.wave} />
		<span className={styles.wave} />
		<span className={styles.dot} />
	</>
);

const DRAWINGS: Record<SpinnerVariant, () => ReactNode> = {
	core: Core,
	drops: Drops,
	orbits: Orbits,
	spokes: Spokes,
	squircle: Squircle,
	lens: () => null,
	ripple: () => null,
};

/**
 * The drawing of a loader, alone and as decoration: `Spinner` and `Loading` say in words
 * what it means. Its size is `--ui-loader-size`, set by who draws it, and
 * `--ui-loader-weight` thickens its lines where it is small.
 *
 * @returns loader mark
 */
export const LoaderMark = ({
	className,
	tone = 'brand',
	variant,
}: LoaderMarkProps) => {
	const Drawing = DRAWINGS[variant];

	return (
		<span
			aria-hidden='true'
			className={cx(styles.root, styles[variant], className)}
			data-tone={tone}
			data-variant={variant}
		>
			<Drawing />
		</span>
	);
};

export interface LoaderMarkProps {
	variant: SpinnerVariant;
	className?: string;
	/** `brand`: the two tones of the app. `current`: both in the color of the text. */
	tone?: 'brand' | 'current';
}
