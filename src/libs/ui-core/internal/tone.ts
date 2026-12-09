import { type IconName } from '../icon/icon.registry.ts';

/**
 * The tones of the kit, one vocabulary for every component that has a `tone`: what
 * something is about, never said by color alone. `neutral` says nothing in particular.
 *
 * A component takes them all, or says which ones make no sense for it with an
 * `Exclude` (a note is never `danger`: that is an Alert). `brand` and `primary` are
 * not states but two colors of the brand: a component that draws one adds it
 * (`Tone | 'brand' | 'primary'` in Badge).
 */
export type Tone = 'danger' | 'info' | 'neutral' | 'success' | 'warning';

/** The icon that goes with each tone. */
export const TONE_ICONS = {
	danger: 'x-circle',
	info: 'info',
	neutral: 'info',
	success: 'check-circle',
	warning: 'alert-triangle',
} as const satisfies Record<Tone, IconName>;
