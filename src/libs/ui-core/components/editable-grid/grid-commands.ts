import { type Confirm } from '../alert-dialog/dialogs.context.ts';
import { toast } from '../toast/toast.store.ts';
import { type EditableGridTexts } from './editable-grid.labels.ts';
import { type GridStore } from './editable-grid.store.ts';
import { type GridRange } from './grid-range.model.ts';

/**
 * What the grid does that asks or tells the person: removing rows once confirmed,
 * and the clipboard of its menu, which the browser may refuse.
 *
 * @param options - the state of the grid, its texts and how it asks to confirm
 *
 * @returns the commands
 */
export const createCommands = ({
	confirm,
	store,
	texts,
}: {
	confirm: Confirm;
	store: GridStore;
	texts: EditableGridTexts;
}) => {
	const commands = {
		/**
		 * Copies a text to the clipboard and says so.
		 *
		 * @param text - the text
		 *
		 * @returns whether the browser let it
		 */
		copyText: async (text: string) => {
			try {
				await navigator.clipboard.writeText(text);
				toast(texts.copied, { tone: 'success' });

				return true;
			} catch {
				toast(texts.copyFailed, { tone: 'warning' });

				return false;
			}
		},
		/**
		 * Takes the cells of a range to the clipboard and empties them; they stay when the
		 * browser refuses the copy.
		 *
		 * @param range - the cells
		 */
		cut: async (range: GridRange) => {
			if (await commands.copyText(store.textOf(range)))
				store.setCells(range, '');
		},
		/** The grid back to its empty rows; with data in it, only once the person confirms. */
		empty: async () => {
			const { filled } = store.totals();
			const isSure =
				filled === 0 ||
				(await confirm({
					confirmLabel: texts.empty,
					message: texts.emptyMessage(filled),
					title: texts.emptyTitle,
					tone: 'danger',
				}));

			if (!isSure) return;

			store.empty();
		},
		/** The clipboard into the selection: the browser asks once for the permission. */
		pasteFromClipboard: async () => {
			let text: string;

			try {
				text = await navigator.clipboard.readText();
			} catch {
				toast(texts.pasteDenied, { tone: 'warning' });

				return;
			}

			store.putText(text);
		},
		/**
		 * Removes rows; more than one with data, only once the person confirms.
		 *
		 * @param top - the first row
		 * @param bottom - the last one
		 */
		removeRows: async (top: number, bottom: number) => {
			const { filledRows } = store.rangeInfo({
				bottom,
				left: 0,
				right: 0,
				top,
			});
			const isSure =
				filledRows <= 1 ||
				(await confirm({
					confirmLabel: texts.remove,
					message: texts.removeRowsMessage(filledRows),
					title: texts.removeRowsTitle(bottom - top + 1),
					tone: 'danger',
				}));

			if (isSure) store.removeRows(top, bottom);
		},
	};

	return commands;
};

export type GridCommands = ReturnType<typeof createCommands>;
