/**
 * The steps a grid can undo and redo: photos of what it held, taken before each
 * change. A text typed in a cell is one step: the photo of before its first
 * character is kept apart until the cell is confirmed.
 *
 * @param limit - how many steps are kept; the oldest ones are dropped
 *
 * @returns the history
 */
export const createHistory = <Photo>(limit: number) => {
	let undone: Photo[] = [];
	let redone: Photo[] = [];
	let before: Photo | undefined;

	const push = (stack: Photo[], photo: Photo) => {
		stack.push(photo);

		if (stack.length > limit) stack.shift();
	};

	const commitEdit = () => {
		if (before === undefined) return;

		push(undone, before);
		redone = [];
		before = undefined;
	};

	return {
		/** The text typed in a cell was confirmed: it is one step. */
		commitEdit,
		canRedo: () => redone.length > 0,
		canUndo: () => undone.length > 0 || before !== undefined,
		/** Whether a text is being typed in a cell, not confirmed yet. */
		isEditing: () => before !== undefined,
		/** Forgets every step: what the grid holds came from outside. */
		forget: () => {
			undone = [];
			redone = [];
			before = undefined;
		},
		/**
		 * Keeps what the grid holds now, before a change: the change can be undone.
		 *
		 * @param photo - the grid as it is
		 */
		remember: (photo: Photo) => {
			commitEdit();
			push(undone, photo);
			redone = [];
		},
		/**
		 * Keeps the grid of before the first character typed in a cell.
		 *
		 * @param photo - the grid as it is
		 */
		startEdit: (photo: Photo) => {
			before ??= photo;
		},
		/**
		 * Goes one step back or forth.
		 *
		 * @param direction - undo or redo
		 * @param current - takes the photo of the grid of now, kept to come back to it
		 *
		 * @returns the photo to show, or nothing when there is no step that way
		 */
		travel: (direction: 'redo' | 'undo', current: () => Photo) => {
			commitEdit();

			const from = direction === 'undo' ? undone : redone;
			const to = direction === 'undo' ? redone : undone;

			if (from.length === 0) return;

			push(to, current());

			return from.pop();
		},
	};
};
