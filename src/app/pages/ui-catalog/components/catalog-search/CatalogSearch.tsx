import { type CommandAction, CommandPalette } from '#libs/ui-core';
import { help } from '../../../../app.help.ts';
import { CATALOG_FAMILIES, exampleId } from '../../catalog.families.ts';

/** Every family, then every example under the one it belongs to. */
const ACTIONS: readonly CommandAction[] = [
	...CATALOG_FAMILIES.map(({ id, description, icon, title }) => ({
		id,
		description,
		group: 'Families',
		href: `/ui/${id}`,
		icon,
		label: title,
	})),
	...CATALOG_FAMILIES.flatMap(({ id, examples, icon, title }) =>
		examples.map((example) => ({
			id: `${id}-${exampleId(example)}`,
			group: title,
			href: `/ui/${id}#${exampleId(example)}`,
			icon,
			label: example,
		})),
	),
];

/**
 * The search of the catalog: any family or example by its name, from anywhere in it
 * with Ctrl + K (⌘ K on an Apple system).
 *
 * @returns catalog search
 */
export const CatalogSearch = ({ onOpenChange, open }: CatalogSearchProps) => (
	<CommandPalette
		actions={ACTIONS}
		// one search per key: the one of the app has it when there is one
		hotkey={help.search ? false : undefined}
		labels={{ placeholder: 'Button, calendar, chart…' }}
		onOpenChange={onOpenChange}
		open={open}
	/>
);

export interface CatalogSearchProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
}
