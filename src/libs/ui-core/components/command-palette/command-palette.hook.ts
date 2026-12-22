import {
	type KeyboardEvent,
	type PointerEvent,
	useEffect,
	useState,
} from 'react';
import { nextEnabled } from '../../internal/listbox/listbox.model.ts';
import { revealOption } from '../../internal/listbox/use-list-window.hook.ts';
import { optionAt, optionId } from '../../internal/listbox/use-listbox.hook.ts';
import { type CommandAction, groupActions } from './command-palette.model.ts';

/**
 * The search of a CommandPalette: what is typed, the results under their
 * headings, the one the keys are on (the first one that can run, after each key
 * typed) and what running one does. The arrows move without wrapping around and
 * skip what is disabled; Enter runs it, and so does a press (`run`). An action
 * with `href` goes there through the link drawn in its option (the router of the
 * app); then the palette closes.
 *
 * @param options - the actions, the id of the list and how the palette closes
 *
 * @returns the search, the results and the handlers
 */
export const useCommandPalette = ({
	listId,
	actions,
	onClose,
}: {
	listId: string;
	actions: readonly CommandAction[];
	onClose: () => void;
}) => {
	const [query, setQuery] = useState('');
	const [place, setPlace] = useState<number>();
	// the mark is where the pointer moved: a tint, without the ring of the keys
	const [isPointed, setIsPointed] = useState(false);
	const groups = groupActions(actions, query);
	const results = groups.flatMap((group) => group.actions);
	// before a move, the keys are on the first result that can run
	const active = place ?? results.findIndex((action) => !action.disabled);

	// the result the keys are on stays in sight; one under the pointer must not move from it
	useEffect(() => {
		if (active < 0 || isPointed) return;

		revealOption(document.getElementById(optionId(listId, active)));
	}, [active, isPointed, listId]);

	const run = (index: number) => {
		const action = results[index];

		if (!action || action.disabled) return;

		// the link of its option is the app's router: its click goes there
		if (action.href !== undefined)
			document
				.getElementById(optionId(listId, index))
				?.querySelector('a')
				?.click();

		action.onSelect?.();
		onClose();
	};

	/** The next result that can run, forwards or backwards; where it is at the end. */
	const next = (step: -1 | 1) => nextEnabled(results, active, step);

	const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
		if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
			event.preventDefault();
			setIsPointed(false);
			setPlace(next(event.key === 'ArrowDown' ? 1 : -1));
		} else if (event.key === 'Enter') {
			event.preventDefault();
			run(active);
		}
	};

	const handleQueryChange = (text: string) => {
		setQuery(text);
		setIsPointed(false);
		setPlace(undefined);
	};

	const handlePointerMove = (event: PointerEvent) => {
		const index = optionAt(event.target);
		const action = results[index];

		if (!action || action.disabled || (isPointed && index === active))
			return;

		setIsPointed(true);
		setPlace(index);
	};

	return {
		active,
		groups,
		handleKeyDown,
		handlePointerMove,
		handleQueryChange,
		isPointed,
		query,
		results,
		run,
	};
};
