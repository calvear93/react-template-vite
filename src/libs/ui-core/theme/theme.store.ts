import {
	readPreference as read,
	writePreference as write,
} from '../internal/preference.ts';
import {
	type Accent,
	ACCENT_STORAGE_KEY,
	ACCENTS,
	BLACK_STORAGE_KEY,
	CONTRAST_STORAGE_KEY,
	type ContrastPreference,
	type Density,
	DENSITY_STORAGE_KEY,
	LINKS_STORAGE_KEY,
	MATERIAL_STORAGE_KEY,
	MOTION_STORAGE_KEY,
	type MotionPreference,
	type ResolvedTheme,
	TEXT_STORAGE_KEY,
	type TextSize,
	THEME_STORAGE_KEY,
	type ThemePreference,
	THEMES,
} from './theme.constants.ts';

/**
 * The appearance of the page: the theme (auto follows the system, light, dark), whether its
 * dark is a pure black (for OLED screens), the accent (the app's own, or one the person chose:
 * data-accent) and the contrast (more, normal, or the system's while
 * the person did not choose). It lives on <html> as data-theme="light|dark", data-dark="black"
 * and data-contrast="more", which the tokens read (styles/), and the choices are remembered per
 * browser. A blocked storage keeps them for the page only.
 *
 * `public/ui-theme-init.js` applies the same rules before the first paint; this store keeps
 * them in step afterwards. Importing it has no side effect: UiProvider starts the sync.
 */
export interface ThemeSnapshot {
	/** The accent the person chose; `null` while the color is the app's own. */
	accent: Accent | null;
	contrast: ContrastPreference;
	/** Compact: less room around and inside everything (with a fine pointer only). */
	density: Density;
	highContrast: boolean;
	/** The motion the person chose; `null` while they follow the system. */
	motion: MotionPreference;
	/** Whether the dark theme is a pure black: a choice, kept while the page is light too. */
	pureBlack: boolean;
	/** Whether the page moves less: the choice of the person, or what the system asks. */
	reducedMotion: boolean;
	/**
	 * Whether the person turned the glass off: surfaces are opaque and nothing is blurred.
	 * The system's «reduce transparency» does the same by itself, in the tokens.
	 */
	reducedTransparency: boolean;
	resolvedTheme: ResolvedTheme;
	/** What the system asks for, whatever the person chose. */
	system: { contrast: boolean; reducedMotion: boolean };
	textSize: TextSize;
	theme: ThemePreference;
	underlineLinks: boolean;
}

const DARK_QUERY = '(prefers-color-scheme: dark)';
const CONTRAST_QUERY = '(prefers-contrast: more)';
const MOTION_QUERY = '(prefers-reduced-motion: reduce)';

const listeners = new Set<() => void>();
let snapshot: ThemeSnapshot | undefined;

const isTheme = (value: unknown): value is ThemePreference =>
	THEMES.includes(value as ThemePreference);

const isAccent = (value: unknown): value is Accent =>
	ACCENTS.includes(value as Accent);

const readDensity = (): Density =>
	read(DENSITY_STORAGE_KEY) === 'compact' ? 'compact' : 'normal';

const compute = (): ThemeSnapshot => {
	const storedAccent = read(ACCENT_STORAGE_KEY);
	const storedTheme = read(THEME_STORAGE_KEY);
	const theme = isTheme(storedTheme) ? storedTheme : 'auto';
	const storedContrast = read(CONTRAST_STORAGE_KEY);
	const contrast =
		storedContrast === 'more' || storedContrast === 'normal'
			? storedContrast
			: null;
	const storedMotion = read(MOTION_STORAGE_KEY);
	const motion =
		storedMotion === 'reduce' || storedMotion === 'full'
			? storedMotion
			: null;
	const system = {
		contrast: matchMedia(CONTRAST_QUERY).matches,
		reducedMotion: matchMedia(MOTION_QUERY).matches,
	};
	const isDark =
		theme === 'dark' ||
		(theme === 'auto' && matchMedia(DARK_QUERY).matches);

	return {
		accent: isAccent(storedAccent) ? storedAccent : null,
		contrast,
		density: readDensity(),
		motion,
		pureBlack: read(BLACK_STORAGE_KEY) === 'true',
		reducedTransparency: read(MATERIAL_STORAGE_KEY) === 'reduced',
		resolvedTheme: isDark ? 'dark' : 'light',
		system,
		textSize: read(TEXT_STORAGE_KEY) === 'large' ? 'large' : 'normal',
		theme,
		underlineLinks: read(LINKS_STORAGE_KEY) === 'underline',
		highContrast:
			contrast === 'more' || (contrast === null && system.contrast),
		reducedMotion:
			motion === 'reduce' || (motion === null && system.reducedMotion),
	};
};

/**
 * Writes an attribute of the root element, or takes it away: only when it is another,
 * since each write makes the browser work out the styles of the whole page again.
 */
const mark = (name: string, value: string | undefined) => {
	const root = document.documentElement;
	const attribute = `data-${name}`;

	if ((root.getAttribute(attribute) ?? undefined) === value) return;

	if (value === undefined) root.removeAttribute(attribute);
	else root.setAttribute(attribute, value);
};

const apply = () => {
	const next = compute();
	// the same appearance (the system told of a change that changes nothing here): the
	// page is as it should be, and nobody is told
	const isSame = JSON.stringify(snapshot) === JSON.stringify(next);

	if (!isSame) snapshot = next;

	mark('theme', next.resolvedTheme);
	// of the dark theme only: a light page never wears it
	mark(
		'dark',
		next.resolvedTheme === 'dark' && next.pureBlack ? 'black' : undefined,
	);
	mark('accent', next.accent ?? undefined);
	mark('contrast', next.highContrast ? 'more' : undefined);
	// always said, either way: the stylesheet stops asking the system once the kit knows
	mark('motion', next.reducedMotion ? 'reduce' : 'full');
	mark('text', next.textSize === 'large' ? 'large' : undefined);
	mark('links', next.underlineLinks ? 'underline' : undefined);
	mark('density', next.density === 'compact' ? 'compact' : undefined);
	mark('material', next.reducedTransparency ? 'reduced' : undefined);

	if (isSame) return;

	for (const listener of listeners) listener();
};

/**
 * The appearance now. The same object until something changes
 * (a stable snapshot for useSyncExternalStore).
 *
 * @returns the current snapshot
 */
export const getThemeSnapshot = (): ThemeSnapshot => (snapshot ??= compute());

/**
 * Listens to every change of the appearance.
 *
 * @param listener - called after each change
 *
 * @returns the function that stops listening
 */
export const subscribeTheme = (listener: () => void) => {
	listeners.add(listener);

	return () => {
		listeners.delete(listener);
	};
};

/**
 * Chooses the theme and remembers it.
 *
 * @param theme - auto (the system's), light or dark
 */
export const setTheme = (theme: ThemePreference) => {
	write(THEME_STORAGE_KEY, theme === 'auto' ? null : theme);
	apply();
};

/**
 * Chooses the accent of the app for this person and remembers it; `null` is the app's own
 * color again.
 *
 * @param accent - one of `ACCENTS`, or null
 */
export const setAccent = (accent: Accent | null) => {
	write(ACCENT_STORAGE_KEY, accent);
	apply();
};

/**
 * Chooses whether the dark theme is a pure black and remembers it. It shows when the page is
 * dark, by choice or because the system is.
 *
 * @param isPureBlack - whether the dark theme has a black background
 */
export const setPureBlack = (isPureBlack: boolean) => {
	write(BLACK_STORAGE_KEY, isPureBlack ? 'true' : null);
	apply();
};

/**
 * Chooses the contrast and remembers it.
 *
 * @param contrast - more, normal, or null to follow the system
 */
export const setContrast = (contrast: ContrastPreference) => {
	write(CONTRAST_STORAGE_KEY, contrast);
	apply();
};

/**
 * Chooses how much the page moves and remembers it; `null` follows the system again.
 *
 * @param motion - reduce, full, or null to follow the system
 */
export const setMotion = (motion: MotionPreference) => {
	write(MOTION_STORAGE_KEY, motion);
	apply();
};

/**
 * Chooses the size of the text of the page and remembers it.
 *
 * @param size - normal or large
 */
export const setTextSize = (size: TextSize) => {
	write(TEXT_STORAGE_KEY, size === 'large' ? 'large' : null);
	apply();
};

/**
 * Chooses how much room the page gives to everything and remembers it. Compact applies with a
 * fine pointer only: under a finger every target keeps its size.
 *
 * @param density - normal or compact
 */
export const setDensity = (density: Density) => {
	write(DENSITY_STORAGE_KEY, density === 'compact' ? 'compact' : null);
	apply();
};

/**
 * Chooses whether links are always underlined and remembers it.
 *
 * @param isUnderlined - whether every link carries its underline
 */
export const setUnderlineLinks = (isUnderlined: boolean) => {
	write(LINKS_STORAGE_KEY, isUnderlined ? 'underline' : null);
	apply();
};

/**
 * Chooses whether surfaces are opaque (no glass, nothing blurred behind them) and remembers
 * it. Glass costs frames on a machine that draws without a graphics card, and some people
 * want none of it.
 *
 * @param isReduced - whether the glass is off
 */
export const setReducedTransparency = (isReduced: boolean) => {
	write(MATERIAL_STORAGE_KEY, isReduced ? 'reduced' : null);
	apply();
};

/**
 * Applies the appearance and follows the system's changes
 * (a page on the auto theme, or with no contrast chosen).
 *
 * @returns the function that stops following
 */
export const startThemeSync = () => {
	const queries = [
		matchMedia(DARK_QUERY),
		matchMedia(CONTRAST_QUERY),
		matchMedia(MOTION_QUERY),
	];

	for (const query of queries) query.addEventListener('change', apply);

	apply();

	return () => {
		for (const query of queries) query.removeEventListener('change', apply);
	};
};
