/** What a loader says once the wait is that long. */
export interface LoadingMessage {
	/** How long the wait has been when the loader starts saying it, in ms. */
	after: number;
	/** What the loader says from then on. */
	text: string;
}

/**
 * When a loader changes what it says, in ms of wait: under the first a wait is a usual
 * one, and the last is where a slow network gives up on a connection.
 */
export const LOADING_WAITS = [4000, 10_000, 20_000] as const;

/**
 * The messages of a long wait, each at its time.
 *
 * @param texts - what a loader says as the wait grows, from the first on
 *
 * @returns the messages, as many as there are times
 */
export const loadingMessages = (texts: readonly string[]): LoadingMessage[] =>
	LOADING_WAITS.flatMap((after, index) => {
		const text = texts[index];

		return text === undefined ? [] : [{ after, text }];
	});

/**
 * What a loader says now: its label, or the last message the wait has reached.
 *
 * @example
 * ```ts
 * loadingText('Loading orders', 0, messages); // 'Loading orders'
 * loadingText('Loading orders', 4000, messages); // the first of the messages
 * ```
 *
 * @param label - what is loading, in words
 * @param elapsed - how long the wait has been, in ms
 * @param messages - what it says as the wait grows, in any order
 *
 * @returns the text
 */
export const loadingText = (
	label: string,
	elapsed: number,
	messages: readonly LoadingMessage[],
) => {
	let reached: LoadingMessage | undefined;

	for (const message of messages)
		if (
			message.after <= elapsed &&
			(reached === undefined || message.after >= reached.after)
		)
			reached = message;

	return reached?.text ?? label;
};

/**
 * How long until a loader changes what it says.
 *
 * @param elapsed - how long the wait has been, in ms
 * @param messages - what it says as the wait grows, in any order
 *
 * @returns the ms left to the next message, or `undefined` after the last one
 */
export const nextLoadingChange = (
	elapsed: number,
	messages: readonly LoadingMessage[],
) => {
	const waits = messages
		.map(({ after }) => after - elapsed)
		.filter((wait) => wait > 0);

	return waits.length > 0 ? Math.min(...waits) : undefined;
};
