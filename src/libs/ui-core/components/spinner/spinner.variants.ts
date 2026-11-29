/**
 * The drawings a spinner has, the first the one of the kit: `pulse`, a ring that beats
 * while another grows inside it. `ring` is the arc on its track the kit had alone.
 */
export const SPINNER_VARIANTS = [
	'pulse',
	'ring',
	'dual',
	'orbit',
	'comet',
	'dotted',
	'ripple',
	'dots',
	'swap',
	'bars',
	'square',
	'flip',
] as const;

export type SpinnerVariant = (typeof SPINNER_VARIANTS)[number];

/** The sizes of a spinner: 16 px (inside a control), 24 px and 40 px. */
export const SPINNER_SIZES = ['sm', 'md', 'lg'] as const;

export type SpinnerSize = (typeof SPINNER_SIZES)[number];
