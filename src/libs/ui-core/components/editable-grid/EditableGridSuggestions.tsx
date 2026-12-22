import { useEffect } from 'react';
import { cx } from '../../internal/cx.ts';
import { Popup } from '../../internal/popup/Popup.tsx';
import { Badge } from '../badge/Badge.tsx';
import { Highlight } from '../highlight/Highlight.tsx';
import {
	type GridSuggestionList,
	suggestionId,
} from './use-grid-suggestions.hook.ts';
import combobox from '../combobox/Combobox.module.css';
import styles from './EditableGrid.module.css';

/**
 * The suggestions of the cell being typed in: a list under it, wider than the cell,
 * each option its value, what it is and its badge, with what was typed marked. The
 * focus stays in the cell: the option the arrows are on is the active descendant of
 * the cell, kept in sight.
 *
 * @returns list of suggestions
 */
export const EditableGridSuggestions = ({
	id,
	label,
	list,
	onPick,
	onPoint,
}: EditableGridSuggestionsProps) => {
	const active = suggestionId(id, list.active);
	const { isPointed } = list;

	useEffect(() => {
		// one under the pointer is in sight, and must not move from it
		if (isPointed) return;

		document.getElementById(active)?.scrollIntoView?.({ block: 'nearest' });
	}, [active, isPointed]);

	return (
		<Popup
			anchor={list.anchor}
			aria-label={label}
			className={styles.suggestions}
			data-pointed={isPointed || undefined}
			id={id}
			onMouseDown={(event) => {
				// the focus stays in the cell while an option is pressed
				event.preventDefault();
			}}
			open
			role='listbox'
		>
			{list.items.map((item, position) => (
				<div
					aria-selected={position === list.active}
					className={cx(combobox.option, styles.suggestion)}
					id={suggestionId(id, position)}
					key={position}
					onMouseDown={() => {
						onPick(position);
					}}
					onPointerMove={() => onPoint(position)}
					role='option'
					tabIndex={-1}
				>
					<span className={styles.suggestionValue}>
						<Highlight
							query={list.text}
							text={item.label ?? item.value}
						/>
					</span>
					{item.detail && (
						<span className={styles.suggestionDetail}>
							<Highlight query={list.text} text={item.detail} />
						</span>
					)}
					{item.badge && (
						<Badge size='sm' tone={item.badge.tone ?? 'brand'}>
							{item.badge.text}
						</Badge>
					)}
				</div>
			))}
		</Popup>
	);
};

interface EditableGridSuggestionsProps {
	/** The id of the list: its options and the cell name it. */
	id: string;
	/** The name of the list. */
	label: string;
	list: GridSuggestionList;
	/** Takes the option at a place of the list. */
	onPick: (position: number) => void;
	/** The pointer moved over the option at a place of the list. */
	onPoint: (position: number) => void;
}
