import { type ReactNode } from 'react';
import { type IconName } from '../../icon/icon.registry.ts';
import { fold } from '../../internal/fold.ts';
import { hasWords, searchWords } from '../../internal/search.ts';

/** Something a CommandPalette offers: a page to go to (`href`) or an action (`onSelect`). */
export interface CommandAction {
	/** Tells it from the others. */
	id: string;
	label: string;
	/** A line under its name. */
	description?: string;
	disabled?: boolean;
	/** The heading it goes under; the ones without a group go first. */
	group?: string;
	/** A page of the app (through its router) or any address. */
	href?: string;
	icon?: IconName;
	/** Other words it is found by («inicio» for «Panel principal»). */
	keywords?: readonly string[];
	/** Drawn in the place of the icon: an avatar, a small picture. */
	leading?: ReactNode;
	onSelect?: () => void;
}

/** The actions under one heading, or under none. */
export interface CommandGroup {
	actions: CommandAction[];
	/** The place of its first action among every result. */
	start: number;
	label?: string;
}

/** What each action is searched by, folded once: a search asks at every key. */
const SEARCHED = new WeakMap<CommandAction, string>();

const searchedText = (action: CommandAction) => {
	let text = SEARCHED.get(action);

	if (text === undefined) {
		text = fold(
			[action.label, action.description, ...(action.keywords ?? [])]
				.filter(Boolean)
				.join(' '),
		);
		SEARCHED.set(action, text);
	}

	return text;
};

/**
 * The actions under their headings, in the order the headings first appear; the
 * ones without a group first. Only those whose name, description or keywords have
 * every word of the search, accents and case aside; all of them for an empty one.
 *
 * @example
 * ```ts
 * groupActions([{ id: 'home', label: 'Inicio', group: 'Páginas' }], 'ini');
 * // [{ label: 'Páginas', start: 0, actions: [{ id: 'home', … }] }]
 * ```
 *
 * @param actions - every action
 * @param query - what was typed
 *
 * @returns the groups that have a match
 */
export const groupActions = (
	actions: readonly CommandAction[],
	query: string,
): CommandGroup[] => {
	const words = searchWords(query);
	const groups = new Map<string | undefined, CommandAction[]>([
		[undefined, []],
	]);

	for (const action of actions) {
		const text = searchedText(action);

		if (!hasWords(text, words)) continue;

		const group = groups.get(action.group);

		if (group) group.push(action);
		else groups.set(action.group, [action]);
	}

	const found: CommandGroup[] = [];
	let start = 0;

	for (const [label, members] of groups) {
		if (members.length === 0) continue;

		found.push({ actions: members, label, start });
		start += members.length;
	}

	return found;
};
