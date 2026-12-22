import { ActionBarExample, CountdownExample } from './bars.examples.tsx';
import {
	ButtonGroupExample,
	ButtonSizesExample,
	ButtonStatesExample,
	ButtonVariantsExample,
	CopyButtonExample,
	PermissionGateExample,
} from './buttons.examples.tsx';
import { DropdownMenuExample } from './menu.examples.tsx';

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
		<CopyButtonExample />
		<CountdownExample />
		<DropdownMenuExample />
		<ActionBarExample />
		<PermissionGateExample />
	</>
);
