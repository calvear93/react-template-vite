import { type KeyboardEvent, useEffect, useRef } from 'react';
import { Popup } from '../../internal/popup/Popup.tsx';
import { moveRovingFocus } from '../../internal/roving-focus.ts';
import { usePanelDismiss } from '../../internal/use-panel-dismiss.hook.ts';
import { DropdownMenuContext } from '../dropdown-menu/dropdown-menu.context.ts';
import {
	DropdownMenuItem,
	DropdownMenuSeparator,
} from '../dropdown-menu/DropdownMenu.tsx';
import { type GridMenu } from './use-grid-menu.hook.ts';
import styles from './EditableGrid.module.css';

const ITEMS = '[role="menuitem"]';

/**
 * The menu of a right click on the grid, as a desktop draws it: at the pointer (or
 * under the cell a key opened it from), the focus on its first action that is not
 * disabled. The arrows move between actions (Home and End jump), Escape closes and
 * gives the focus back to what had it, Tab, a press outside, a scroll of the page or
 * a resize close it; choosing an action closes it, gives the focus back and runs it.
 *
 * @returns menu, or nothing while it is closed
 */
export const EditableGridMenu = ({ menu, onClose }: EditableGridMenuProps) => {
	const panel = useRef<HTMLDivElement>(null);
	const isOpen = menu !== null;
	const dismiss = usePanelDismiss({
		isOpen,
		root: panel,
		close: () => {
			onClose(false);
		},
	});

	// opening moves the focus into the menu
	useEffect(() => {
		if (!menu) return;

		panel.current
			?.querySelector<HTMLElement>(`${ITEMS}:not([aria-disabled="true"])`)
			?.focus();
	}, [menu]);

	// a menu at a point does not follow what is under it: a scroll or a resize closes it
	useEffect(() => {
		if (!isOpen) return;

		const handleScroll = ({ target }: Event) => {
			if (!(target instanceof Node && panel.current?.contains(target)))
				onClose(false);
		};

		const handleResize = () => {
			onClose(false);
		};

		window.addEventListener('scroll', handleScroll, true);
		window.addEventListener('resize', handleResize);

		return () => {
			window.removeEventListener('scroll', handleScroll, true);
			window.removeEventListener('resize', handleResize);
		};
	}, [isOpen, onClose]);

	if (!menu) return null;

	const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
		if (
			moveRovingFocus(event, { orientation: 'vertical', selector: ITEMS })
		)
			return;

		if (event.key === 'Tab') onClose(false);

		// only the menu closes: not the dialog the grid may be in
		dismiss.closeOnEscape(
			event,
			menu.back instanceof HTMLElement ? menu.back : null,
		);
	};

	return (
		<Popup
			align='start'
			anchor={menu.anchor}
			className={styles.menu}
			gap={menu.isPoint ? 2 : undefined}
			onKeyDown={handleKeyDown}
			open
			ref={panel}
			side='bottom'
		>
			<div aria-label={menu.label} role='menu'>
				<DropdownMenuContext
					value={() => {
						onClose(true);
					}}
				>
					{menu.entries.map((entry, index) =>
						entry ? (
							<DropdownMenuItem
								disabled={entry.disabled}
								icon={entry.icon}
								key={entry.label}
								onSelect={entry.onSelect}
								tone={entry.tone}
							>
								{entry.label}
								{entry.hint && (
									<span className={styles.hint}>
										{entry.hint}
									</span>
								)}
							</DropdownMenuItem>
						) : (
							<DropdownMenuSeparator key={`separator-${index}`} />
						),
					)}
				</DropdownMenuContext>
			</div>
		</Popup>
	);
};

interface EditableGridMenuProps {
	menu: GridMenu | null;
	/** Closes the menu; `refocus` gives the focus back to what had it. */
	onClose: (refocus: boolean) => void;
}
