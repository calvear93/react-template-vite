import { useEffect } from 'react';
import { Icon } from '../../icon/Icon.tsx';
import { Badge } from '../badge/Badge.tsx';
import { Spinner } from '../spinner/Spinner.tsx';
import { type EditableGridTexts } from './editable-grid.labels.ts';
import { type GridLookupView, type GridStore } from './editable-grid.store.ts';
import styles from './EditableGrid.module.css';

const textOf = ({ state, text }: GridLookupView, texts: EditableGridTexts) => {
	if (state === 'searching') return texts.searching;
	if (state === 'missing') return texts.missing;
	if (state === 'failed') return texts.failed;

	return text;
};

/**
 * The lookup cell of a row: what the value of another cell is, with the mark of its
 * state. While it has nothing to say of its value yet, it asks for it: only the
 * cells in the page ask, each value once.
 *
 * @returns lookup cell
 */
export const EditableGridLookup = ({
	store,
	texts,
	view,
}: EditableGridLookupProps) => {
	const { badge, state, value } = view;
	const text = textOf(view, texts);

	useEffect(
		() => (state === 'searching' ? store.watchLookup(value) : undefined),
		[state, store, value],
	);

	return (
		<span
			className={styles.lookup}
			data-state={state}
			title={text || undefined}
		>
			{badge && (
				<Badge size='sm' tone={badge.tone ?? 'brand'}>
					{badge.text}
				</Badge>
			)}
			{/* only for the eyes: one live region per row would say it once per value pasted */}
			{state === 'searching' && (
				<Spinner aria-hidden label={texts.searching} role={undefined} />
			)}
			{state === 'missing' && <Icon name='alert-circle' size='sm' />}
			{state === 'failed' && <Icon name='alert-triangle' size='sm' />}
			{text && <span className={styles.text}>{text}</span>}
		</span>
	);
};

interface EditableGridLookupProps {
	store: GridStore;
	texts: EditableGridTexts;
	view: GridLookupView;
}
