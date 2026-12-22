import {
	AlertDialogExample,
	DialogExample,
	DialogsExample,
	DrawerExample,
	HoverCardExample,
	UnsavedExample,
} from './dialogs.examples.tsx';
import { PopoverExample, TooltipExample } from './hints.examples.tsx';

/**
 * Dialogs, panels and hints that come over the page.
 *
 * @returns examples of the family
 */
export const AskFamily = () => (
	<>
		<DialogExample />
		<AlertDialogExample />
		<DialogsExample />
		<UnsavedExample />
		<DrawerExample />
		<PopoverExample />
		<TooltipExample />
		<HoverCardExample />
	</>
);
