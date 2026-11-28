import { type ComponentProps, Fragment } from 'react';
import { type UiTexts } from '../../i18n/en.ts';
import { useTexts } from '../../i18n/texts.hook.ts';
import { cx } from '../../internal/cx.ts';
import { defined } from '../../internal/defined.ts';
import { isApplePlatform } from '../../internal/use-hotkeys.hook.ts';
import { VisuallyHidden } from '../visually-hidden/VisuallyHidden.tsx';
import styles from './Kbd.module.css';

/**
 * A key of the keyboard, as in a shortcut written next to what it does. With
 * `keys` it is a combination: one key each, joined by «+». `mod` is the key of
 * shortcuts of the system the person uses: ⌘ on an Apple one (named «Command» for
 * assistive technology), Ctrl elsewhere.
 *
 * @example
 * ```tsx
 * <Kbd>Esc</Kbd>
 * <Kbd keys={['mod', 'K']} />
 * ```
 *
 * @returns kbd
 */
export const Kbd = ({
	children,
	className,
	keys,
	labels,
	...props
}: KbdProps) => {
	const texts = { ...useTexts().kbd, ...defined(labels) };

	if (!keys)
		return (
			<kbd className={cx(styles.root, className)} {...props}>
				{children}
			</kbd>
		);

	const apple = keys.includes('mod') && isApplePlatform();
	const label = (key: string) => {
		if (key !== 'mod') return key;
		if (!apple) return texts.control;

		return (
			<>
				<span aria-hidden>⌘</span>
				<VisuallyHidden>{texts.command}</VisuallyHidden>
			</>
		);
	};

	return (
		<kbd className={cx(styles.combo, className)} {...props}>
			{keys.map((key, index) => (
				// a combination never repeats a key: the key is its own id
				<Fragment key={key}>
					{index > 0 && <span className={styles.plus}>+</span>}
					<kbd className={styles.root}>{label(key)}</kbd>
				</Fragment>
			))}
		</kbd>
	);
};

export interface KbdProps extends ComponentProps<'kbd'> {
	/** A combination, in the order pressed: `['mod', 'Shift', 'K']`. */
	keys?: readonly string[];
	/** Replaces some of the texts of the language (`kbd`). */
	labels?: Partial<UiTexts['kbd']>;
}
