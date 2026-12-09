import { useState } from 'react';
import {
	type ColumnFilterOption,
	searchOptions,
	toColumnFilterOptions,
} from './column-filter.model.ts';

/**
 * The state of a ColumnFilter: whether its panel is open, what is searched in it
 * and the values checked there (a draft: the filter changes only when it is
 * applied). Opening starts the draft from the filter, every value checked while
 * nothing is filtered; closing without applying forgets it.
 *
 * @param options - the values of the column, the filter and where it goes
 *
 * @returns the state of the panel and its actions
 */
export const useColumnFilter = ({
	onValueChange,
	options,
	value,
}: {
	options: readonly (ColumnFilterOption | string)[];
	value: readonly string[];
	onValueChange: (values: string[]) => void;
}) => {
	const [isOpen, setIsOpen] = useState(false);
	const [query, setQuery] = useState('');
	const [draft, setDraft] = useState<ReadonlySet<string>>(new Set());
	const all = toColumnFilterOptions(options);
	const matches = searchOptions(all, query);
	const checkedMatches = matches.filter((option) =>
		draft.has(option.value),
	).length;
	const chosen = all
		.filter((option) => draft.has(option.value))
		.map((option) => option.value);
	let allState: boolean | 'mixed' = 'mixed';

	if (checkedMatches === 0) allState = false;
	else if (checkedMatches === matches.length) allState = true;

	const setOpen = (open: boolean) => {
		if (open) {
			setDraft(
				new Set(
					value.length > 0
						? value
						: all.map((option) => option.value),
				),
			);
			setQuery('');
		}

		setIsOpen(open);
	};

	const toggle = (option: string) => {
		const next = new Set(draft);

		if (next.has(option)) next.delete(option);
		else next.add(option);

		setDraft(next);
	};

	/** Checks every value the search shows, or takes them all off when they all are. */
	const toggleAll = () => {
		const next = new Set(draft);

		for (const option of matches)
			if (allState === true) next.delete(option.value);
			else next.add(option.value);

		setDraft(next);
	};

	/** Every value checked is no filter at all. */
	const apply = () => {
		onValueChange(chosen.length === all.length ? [] : chosen);
		setIsOpen(false);
	};

	const clear = () => {
		onValueChange([]);
		setIsOpen(false);
	};

	return {
		allState,
		apply,
		canApply: chosen.length > 0,
		clear,
		draft,
		isOpen,
		matches,
		query,
		setOpen,
		setQuery,
		toggle,
		toggleAll,
	};
};
