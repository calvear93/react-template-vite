import { clamp } from '../../internal/clamp.ts';

/** A colour by its hue (0 to 360), and its saturation and its value (0 to 1). */
export interface Hsv {
	h: number;
	s: number;
	v: number;
}

/** A colour as `#rrggbb`. */
export type HexColor = `#${string}`;

const HUES = 360;
const SECTOR = 60;
const FULL = 255;

/**
 * A colour as `#rrggbb`, from what a person typed: with or without `#`, three or six
 * digits, any case.
 *
 * @param text - what was typed
 *
 * @returns the colour; nothing when it is not one
 */
export const parseHex = (text: string): HexColor | undefined => {
	const digits = text.trim().replace(/^#/u, '').toLowerCase();

	if (/^[\da-f]{6}$/u.test(digits)) return `#${digits}`;
	if (/^[\da-f]{3}$/u.test(digits))
		return `#${[...digits].map((digit) => digit + digit).join('')}`;

	return undefined;
};

/**
 * The hue, the saturation and the value of a colour.
 *
 * @param hex - the colour, as `#rrggbb`
 *
 * @returns its parts; a grey has the hue 0
 */
export const hexToHsv = (hex: HexColor): Hsv => {
	const [r = 0, g = 0, b = 0] = [1, 3, 5].map(
		(at) => Number.parseInt(hex.slice(at, at + 2), 16) / FULL,
	);
	const v = Math.max(r, g, b);
	const spread = v - Math.min(r, g, b);

	if (spread === 0) return { h: 0, s: 0, v };

	let sector = (r - g) / spread + 4;

	if (v === r) sector = (g - b) / spread;
	else if (v === g) sector = (b - r) / spread + 2;

	return {
		h: (sector * SECTOR + HUES) % HUES,
		s: spread / v,
		v,
	};
};

/**
 * The colour of a hue, a saturation and a value. What is out of its scale is brought to
 * its end.
 *
 * @param color - its parts
 *
 * @returns the colour, as `#rrggbb`
 */
export const hsvToHex = (color: Hsv): HexColor => {
	const h = ((color.h % HUES) + HUES) % HUES;
	const s = clamp(color.s, 0, 1);
	const v = clamp(color.v, 0, 1);

	const channel = (offset: number) => {
		const k = (offset + h / SECTOR) % 6;
		const share = v - v * s * clamp(Math.min(k, 4 - k), 0, 1);

		return Math.round(share * FULL)
			.toString(16)
			.padStart(2, '0');
	};

	return `#${channel(5)}${channel(3)}${channel(1)}`;
};
