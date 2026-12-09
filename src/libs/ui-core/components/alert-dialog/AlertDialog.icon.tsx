import { Icon } from '../../icon/Icon.tsx';
import { cx } from '../../internal/cx.ts';
import { TONE_ICONS } from '../../internal/tone.ts';
import { type DialogTone } from './dialogs.context.ts';
import styles from './AlertDialog.module.css';

/**
 * The icon of what a dialog is about, in a tinted circle: the state is not told
 * by a colour alone. Nothing for `neutral`: a dialog that is about nothing in
 * particular has no icon. Shared by the three dialogs of the questions, and not
 * part of the kit's API.
 *
 * @returns icon of the tone, or nothing
 */
export const DialogToneIcon = ({ tone }: { tone: DialogTone }) =>
	tone === 'neutral' ? null : (
		<span aria-hidden className={cx(styles.icon, styles[tone])}>
			<Icon name={TONE_ICONS[tone]} />
		</span>
	);
