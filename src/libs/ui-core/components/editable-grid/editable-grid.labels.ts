import { formatNumber } from '../../format/number.ts';
import { type CountedText, type UiTexts } from '../../i18n/en.ts';
import { plural } from '../../internal/plural.ts';

/** The texts of an EditableGrid as a language gives them; its `labels` take the place of any of them. */
export type EditableGridLabels = UiTexts['editableGrid'];

/**
 * The texts of a grid, ready to be said: one that counts takes its number, written as the
 * locale writes it, and the form its language has for that count.
 *
 * @example
 * ```ts
 * const texts = gridTexts(UI_TEXTS_EN.editableGrid, 'en');
 *
 * texts.clearCells(1); // 'Clear cell'
 * texts.clearCells(1200); // 'Clear 1,200 cells'
 * texts.cell('Code', 1200); // 'Code, row 1,200'
 * ```
 *
 * @param labels - the texts of the language, those of the app over them
 * @param locale - the locale of the page
 *
 * @returns every text: the ones with a number, as functions of it
 */
export const gridTexts = (labels: EditableGridLabels, locale: string) => {
	const figure = (value: number) => formatNumber(value, locale);
	const counted = (text: CountedText) => (count: number) =>
		plural(count, text[0], text[1], locale).replace(
			'{count}',
			figure(count),
		);
	const rowsWithData = counted(labels.count);
	const suggestions = counted(labels.suggestions);

	return {
		...labels,
		add: counted(labels.add),
		clearCells: counted(labels.clearCells),
		clearRows: counted(labels.clearRows),
		copyRows: counted(labels.copyRows),
		duplicate: counted(labels.duplicate),
		emptyMessage: counted(labels.emptyMessage),
		errors: counted(labels.errors),
		figure,
		insertAbove: counted(labels.insertAbove),
		insertBelow: counted(labels.insertBelow),
		removeRows: counted(labels.removeRows),
		removeRowsMessage: counted(labels.removeRowsMessage),
		removeRowsTitle: counted(labels.removeRowsTitle),
		cell: (title: string, row: number) => labels.cell(title, figure(row)),
		menu: (row: number) => labels.menu(figure(row)),
		removeRow: (row: number) => labels.removeRow(figure(row)),
		count: (filled: number, total: number) =>
			rowsWithData(filled).replace('{total}', figure(total)),
		menuRows: (first: number, last: number) =>
			labels.menuRows(figure(first), figure(last)),
		suggestions: (count: number) =>
			count === 0 ? labels.noSuggestions : suggestions(count),
	};
};

/** The texts of a grid as its parts say them (`gridTexts`). */
export type EditableGridTexts = ReturnType<typeof gridTexts>;
