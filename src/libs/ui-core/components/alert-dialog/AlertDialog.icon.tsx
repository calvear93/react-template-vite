import { TONE_ICONS } from '../../internal/tone.ts';
import { IconTile, type IconTileColor } from '../icon-tile/IconTile.tsx';
import { type DialogTone } from './dialogs.context.ts';
import styles from './AlertDialog.module.css';

const COLORS: Record<Exclude<DialogTone, 'neutral'>, IconTileColor> = {
	danger: 'red',
	info: 'teal',
	success: 'green',
	warning: 'orange',
};

/**
 * The icon of what a dialog is about, on a tile of its color: the state is not told
 * by a colour alone. Nothing for `neutral`: a dialog that is about nothing in
 * particular has no icon. Shared by the three dialogs of the questions, and not
 * part of the kit's API.
 *
 * @returns icon of the tone, or nothing
 */
export const DialogToneIcon = ({ tone }: { tone: DialogTone }) =>
	tone === 'neutral' ? null : (
		<IconTile
			className={styles.icon}
			color={COLORS[tone]}
			icon={TONE_ICONS[tone]}
			size='lg'
		/>
	);
