import {
	type KeyboardEvent,
	type ReactNode,
	useEffect,
	useId,
	useRef,
	useSyncExternalStore,
} from 'react';
import { Icon } from '../../icon/Icon.tsx';
import { cx } from '../../internal/cx.ts';
import { Popup } from '../../internal/popup/Popup.tsx';
import { moveRovingFocus } from '../../internal/roving-focus.ts';
import { usePanelDismiss } from '../../internal/use-panel-dismiss.hook.ts';
import {
	closeContextMenu,
	type ContextMenuAction,
	type ContextMenuItem,
	contextMenuStore,
	type OpenContextMenu,
} from './context-menu.store.ts';
import menuStyles from '../dropdown-menu/DropdownMenu.module.css';
import styles from './ContextMenu.module.css';

export {
	closeContextMenu,
	type ContextMenuAction,
	type ContextMenuAt,
	type ContextMenuItem,
	type ContextMenuOptions,
	type ContextMenuRow,
	showContextMenu,
} from './context-menu.store.ts';

const ITEMS = '[role="menuitem"], [role="menuitemcheckbox"]';

/** Gives the focus back to what had it before the menu. */
const refocus = ({ back }: OpenContextMenu) => {
	if (back instanceof HTMLElement && back.isConnected) back.focus();
};

interface ActionProps {
	action: ContextMenuAction;
	onSelect: (action: ContextMenuAction) => void;
}

const Action = ({ action, onSelect }: ActionProps) => {
	const { checked, disabled = false, hint, icon, label, leading } = action;
	const isChoice = checked !== undefined;

	return (
		<button
			aria-checked={isChoice ? checked : undefined}
			aria-disabled={disabled || undefined}
			className={cx(
				menuStyles.item,
				action.tone === 'danger' && menuStyles.danger,
			)}
			data-id={action.id}
			onClick={disabled ? undefined : () => onSelect(action)}
			role={isChoice ? 'menuitemcheckbox' : 'menuitem'}
			tabIndex={-1}
			type='button'
		>
			{isChoice && (
				<span className={styles.check}>
					{checked && <Icon name='check' size='sm' />}
				</span>
			)}
			{leading === undefined ? (
				icon && (
					<Icon className={menuStyles.icon} name={icon} size='sm' />
				)
			) : (
				<span className={styles.leading}>{leading}</span>
			)}
			{label}
			{hint && <span className={styles.hint}>{hint}</span>}
		</button>
	);
};

/**
 * A choice of a row: its mark alone, named by its label.
 *
 * @param props - the choice and what selects it
 *
 * @returns the button of the choice
 */
const Choice = ({ action, onSelect }: ActionProps) => {
	const { checked = false, disabled = false, icon, label, leading } = action;

	return (
		<button
			aria-checked={checked}
			aria-disabled={disabled || undefined}
			aria-label={label}
			className={styles.choice}
			data-id={action.id}
			onClick={disabled ? undefined : () => onSelect(action)}
			role='menuitemcheckbox'
			tabIndex={-1}
			title={label}
			type='button'
		>
			{leading ?? (icon && <Icon name={icon} size='sm' />)}
		</button>
	);
};

interface GroupProps {
	children: ReactNode;
	label: string;
}

const Group = ({ children, label }: GroupProps) => {
	const labelId = useId();

	return (
		<div aria-labelledby={labelId} role='group'>
			<div className={menuStyles.groupLabel} id={labelId}>
				{label}
			</div>
			{children}
		</div>
	);
};

interface EntriesProps {
	items: readonly ContextMenuItem[];
	onSelect: (action: ContextMenuAction) => void;
}

const Entries = ({ items, onSelect }: EntriesProps) =>
	items.map((item, index) => {
		if (item.type === 'separator')
			return (
				<div
					className={menuStyles.separator}
					// a line has no name: its place tells it apart
					key={`separator-${index}`}
					role='separator'
				/>
			);

		if (item.type === 'row')
			return (
				<Group key={`row-${item.label}`} label={item.label}>
					<div className={styles.row} data-row>
						{item.items.map((choice) => (
							<Choice
								action={choice}
								key={choice.id}
								onSelect={onSelect}
							/>
						))}
					</div>
				</Group>
			);

		if (item.type === 'group')
			return (
				<Group key={`group-${item.label}`} label={item.label}>
					<Entries items={item.items} onSelect={onSelect} />
				</Group>
			);

		return <Action action={item} key={item.id} onSelect={onSelect} />;
	});

/** In a row of choices, the arrows across move along it, around its ends and over the disabled ones. */
const moveAlongRow = (event: KeyboardEvent) => {
	const from = document.activeElement;
	const row = from?.closest('[data-row]');

	if (!(row && from instanceof HTMLElement)) return;

	event.preventDefault();

	// from the place of the focus in the whole row: a press can leave it on a disabled one
	const choices = [...row.querySelectorAll<HTMLElement>(ITEMS)];
	const at = choices.indexOf(from);
	const around = [...choices.slice(at + 1), ...choices.slice(0, at)];

	if (event.key === 'ArrowLeft') around.reverse();

	around
		.find((choice) => choice.getAttribute('aria-disabled') !== 'true')
		?.focus();
};

const Menu = ({ menu }: { menu: OpenContextMenu }) => {
	const panel = useRef<HTMLDivElement>(null);
	const dismiss = usePanelDismiss({
		close: closeContextMenu,
		isOpen: true,
		root: panel,
	});

	// opening moves the focus into the menu
	useEffect(() => {
		const first = panel.current?.querySelector<HTMLElement>(
			`:is(${ITEMS}):not([aria-disabled="true"])`,
		);

		(
			first ?? panel.current?.querySelector<HTMLElement>('[role="menu"]')
		)?.focus();
	}, []);

	// a menu at a point does not follow what is under it: a scroll or a resize closes it,
	// and so does the window that is left for another
	useEffect(() => {
		const handleScroll = ({ target }: Event) => {
			if (!(target instanceof Node && panel.current?.contains(target)))
				closeContextMenu();
		};

		window.addEventListener('scroll', handleScroll, true);
		window.addEventListener('resize', closeContextMenu);
		window.addEventListener('blur', closeContextMenu);

		return () => {
			window.removeEventListener('scroll', handleScroll, true);
			window.removeEventListener('resize', closeContextMenu);
			window.removeEventListener('blur', closeContextMenu);
		};
	}, []);

	const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
		if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
			moveAlongRow(event);

			return;
		}

		if (
			moveRovingFocus(event, { orientation: 'vertical', selector: ITEMS })
		)
			return;

		if (event.key === 'Tab') {
			event.preventDefault();
			closeContextMenu();
			refocus(menu);
		}

		// only the menu closes: not the dialog it may be over
		dismiss.closeOnEscape(
			event,
			menu.back instanceof HTMLElement && menu.back.isConnected
				? menu.back
				: null,
		);
	};

	const select = (action: ContextMenuAction) => {
		closeContextMenu();
		refocus(menu);
		action.onSelect?.();
	};

	return (
		<Popup
			align='start'
			anchor={menu.anchor}
			className={styles.menu}
			gap={menu.isPoint ? 2 : undefined}
			// its own menu is not the browser's
			onContextMenu={(event) => event.preventDefault()}
			onKeyDown={handleKeyDown}
			open
			ref={panel}
			side='bottom'
		>
			<div aria-label={menu.label} role='menu' tabIndex={-1}>
				<Entries items={menu.items} onSelect={select} />
			</div>
		</Popup>
	);
};

/**
 * Shows the context menus asked with `showContextMenu`: `UiProvider` mounts it, once
 * per app. The menu is the one of a right click on the grid: at the pointer (or
 * under the element a key opened it from), the focus on its first action that is
 * not disabled. The arrows move between actions (Home and End jump), Escape closes
 * and gives the focus back to what had it; Tab, a press outside, a scroll, a resize
 * or the window losing the focus close it; choosing an action closes it, gives the
 * focus back and runs it.
 *
 * @returns the menu on screen, or nothing
 */
export const ContextMenuHost = () => {
	const menu = useSyncExternalStore(
		contextMenuStore.subscribe,
		contextMenuStore.getSnapshot,
		() => null,
	);

	// a menu opened again is a new one: its place and its focus start over
	return menu ? <Menu key={menu.id} menu={menu} /> : null;
};
