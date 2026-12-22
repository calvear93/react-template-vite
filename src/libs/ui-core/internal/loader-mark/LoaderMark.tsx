import { type CSSProperties, type ReactNode, useId } from 'react';
import { type SpinnerVariant } from '../../components/spinner/spinner.variants.ts';
import { cx } from '../cx.ts';
import styles from './LoaderMark.module.css';

/** The outline of an icon of the system: a square whose sides never quite straighten. */
const SQUIRCLE =
	'M256 0C460 0 512 52 512 256S460 512 256 512 0 460 0 256 52 0 256 0Z';

const ELLIPSE = { cx: 256, cy: 256, pathLength: 100, rx: 192, ry: 82 };

const SPOKES = Array.from({ length: 8 }, (_, index) => index);

const Spokes = () =>
	SPOKES.map((index) => (
		<span
			className={styles.spoke}
			key={index}
			style={{ '--ui-loader-index': index } as CSSProperties}
		/>
	));

const Orbits = () => (
	<svg focusable='false' viewBox='46 46 420 420'>
		<g transform='rotate(-45 256 256)'>
			<ellipse className={styles.track} {...ELLIPSE} />
			<ellipse className={styles.light} {...ELLIPSE} />
		</g>
		<g className={styles.second} transform='rotate(45 256 256)'>
			<ellipse className={styles.track} {...ELLIPSE} />
			<ellipse className={styles.light} {...ELLIPSE} />
		</g>
		<circle className={styles.nucleus} cx='256' cy='256' r='46' />
	</svg>
);

const Squircle = () => (
	<svg focusable='false' viewBox='-32 -32 576 576'>
		<path className={styles.track} d={SQUIRCLE} />
		<path className={styles.tail} d={SQUIRCLE} pathLength={100} />
		<path className={styles.middle} d={SQUIRCLE} pathLength={100} />
		<path className={styles.head} d={SQUIRCLE} pathLength={100} />
	</svg>
);

/* the filter blurs the two drops and hardens the result: where they touch they are one */
const Drops = () => {
	const id = useId();

	return (
		<svg focusable='false' viewBox='0 0 100 100'>
			<filter height='160%' id={id} width='160%' x='-30%' y='-30%'>
				<feGaussianBlur stdDeviation='5' />
				<feColorMatrix values='1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 20 -8' />
			</filter>
			<g className={styles.pair} filter={`url(#${id})`}>
				<circle className={styles.drop} cx='50' cy='50' r='19' />
				<circle className={styles.drop} cx='50' cy='50' r='19' />
			</g>
		</svg>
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
