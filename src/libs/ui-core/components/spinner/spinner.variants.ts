/**
 * The drawings a loader has, each for a control or for an area. `core`, a dot that sends
 * out waves, is the one of a `Spinner`; `drops`, two drops that melt into one, the one of
 * a `Loading`.
 */
export const SPINNER_VARIANTS = [
	'core',
	'drops',
	'spokes',
	'orbits',
	'squircle',
	'lens',
	'ripple',
] as const;

export type SpinnerVariant = (typeof SPINNER_VARIANTS)[number];

/** The sizes of a spinner: 16 px (inside a control), 24 px and 40 px. */
export const SPINNER_SIZES = ['sm', 'md', 'lg'] as const;

export type SpinnerSize = (typeof SPINNER_SIZES)[number];
