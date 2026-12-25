/** How far a person got in a tutorial. */
export interface TutorialProgress {
	/** Reached its end once. */
	done?: boolean;
	/** The step it was left at; 0 once it ends. */
	step?: number;
}

/**
 * How far the person got in each tutorial, in this browser; nothing when it blocks
 * the storage.
 *
 * @param key - where it is kept
 *
 * @returns the progress by the id of the tutorial
 */
export const readTutorialProgress = (
	key: string,
): Record<string, TutorialProgress | undefined> => {
	try {
		const kept: unknown = JSON.parse(localStorage.getItem(key) ?? '{}');

		return kept && typeof kept === 'object'
			? (kept as Record<string, TutorialProgress>)
			: {};
	} catch {
		return {};
	}
};

/**
 * Keeps how far the person got in a tutorial. With the storage blocked the tutorial
 * works, and its progress is not remembered.
 *
 * @param key - where it is kept
 * @param id - the tutorial
 * @param changes - what is new
 */
export const keepTutorialProgress = (
	key: string,
	id: string,
	changes: TutorialProgress,
) => {
	const all = readTutorialProgress(key);

	try {
		localStorage.setItem(
			key,
			JSON.stringify({ ...all, [id]: { ...all[id], ...changes } }),
		);
	} catch {
		// storage blocked: the tutorial works, and its progress is not remembered
	}
};
