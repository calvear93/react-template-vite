import { ActionBarExample, CountdownExample } from './bars.examples.tsx';
import {
	ButtonGroupExample,
	ButtonSizesExample,
	ButtonStatesExample,
	ButtonVariantsExample,
	CopyButtonExample,
	IconButtonExample,
	PermissionGateExample,
} from './buttons.examples.tsx';
import {
	ContextMenuExample,
	DropdownMenuExample,
	MoreItemsExample,
} from './menu.examples.tsx';

/**
 * Buttons, menus and bars: what makes something happen.
 *
 * @returns examples of the family
 */
export const ActFamily = () => (
	<>
		<ButtonVariantsExample />
		<ButtonSizesExample />
		<ButtonStatesExample />
		<ButtonGroupExample />
		<IconButtonExample />
		<CopyButtonExample />
		<CountdownExample />
		<DropdownMenuExample />
		<MoreItemsExample />
		<ContextMenuExample />
		<ActionBarExample />
		<PermissionGateExample />
	</>
);
