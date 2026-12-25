import { useId } from 'react';
import { useTexts } from '../../i18n/texts.hook.ts';
import { defined } from '../../internal/defined.ts';
import { MENU_SHORTCUTS } from '../app-shell/menu-shortcuts.hook.ts';
import { Button } from '../button/Button.tsx';
import { Dialog } from '../dialog/Dialog.tsx';
import { Kbd } from '../kbd/Kbd.tsx';
import {
	type Shortcut,
	type ShortcutsDialogProps,
} from './ShortcutsDialog.tsx';
import styles from './ShortcutsDialog.module.css';

/** The shortcuts that belong together, under their name. */
const ShortcutGroup = ({
	items,
	title,
}: {
	items: readonly Shortcut[];
	title: string;
}) => {
	const id = useId();

	return (
		<section>
			<h3 className={styles.title} id={id}>
				{title}
			</h3>
			<ul aria-labelledby={id} className={styles.list}>
				{items.map(({ keys, label }) => (
					<li className={styles.item} key={keys.join('+')}>
						<span>{label}</span>
						<Kbd keys={keys} />
					</li>
				))}
			</ul>
		</section>
	);
};

/**
 * The window of a ShortcutsDialog, whole. ShortcutsDialog loads it on demand and
 * mounts it when it first opens.
 *
 * @returns the window of the shortcuts
 */
export const ShortcutsWindow = ({
	className,
	items = [],
	labels,
	menu = [],
	onOpenChange,
	open,
}: ShortcutsDialogProps) => {
	const texts = { ...useTexts().shortcuts, ...defined(labels) };
	const links = menu
		.flatMap((section) => section.items)
		.slice(0, MENU_SHORTCUTS)
		.map(({ label }, index) => ({
			keys: ['Alt', String(index + 1)],
			label,
		}));

	return (
		<Dialog
			className={className}
			footer={
				<Button onClick={() => onOpenChange(false)}>
					{texts.done}
				</Button>
			}
			onOpenChange={onOpenChange}
			open={open}
			size='sm'
			title={texts.title}
		>
			<div className={styles.root}>
				{links.length > 0 && (
					<ShortcutGroup items={links} title={texts.menu} />
				)}
				<ShortcutGroup
					items={[...items, { keys: ['?'], label: texts.list }]}
					title={texts.general}
				/>
			</div>
		</Dialog>
	);
};
