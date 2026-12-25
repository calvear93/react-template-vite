import {
	ShortcutsDialogExample,
	TutorialsDialogExample,
} from './help.examples.tsx';
import { PaletteExample } from './palette.examples.tsx';
import { SectionNavExample } from './sections.examples.tsx';
import {
	AppShellExample,
	NavigationProgressExample,
	PageHeaderExample,
	SettingsDialogExample,
	UserMenuExample,
} from './shell.examples.tsx';
import { TabsExample, TabsVariantsExample } from './tabs.examples.tsx';
import {
	BreadcrumbExample,
	PaginationExample,
	StepperExample,
} from './trail.examples.tsx';

/**
 * The frame of the app and the ways around it.
 *
 * @returns examples of the family
 */
export const NavigateFamily = () => (
	<>
		<AppShellExample />
		<PageHeaderExample />
		<UserMenuExample />
		<SettingsDialogExample />
		<TutorialsDialogExample />
		<ShortcutsDialogExample />
		<NavigationProgressExample />
		<BreadcrumbExample />
		<StepperExample />
		<PaginationExample />
		<TabsExample />
		<TabsVariantsExample />
		<SectionNavExample />
		<PaletteExample />
	</>
);
