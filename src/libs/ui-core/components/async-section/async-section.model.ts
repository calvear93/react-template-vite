/** What an area that depends on data shows: one of these at a time. */
export type AsyncStatus = 'empty' | 'error' | 'loading' | 'ready';

/** The state of the data an area depends on, as a status or as the flags of a hook. */
export interface AsyncState {
	/** The data could not be loaded: shown with «Reintentar» when there is `onRetry`. */
	error?: unknown;
	/** The data came, and there is nothing in it. */
	isEmpty?: boolean;
	isLoading?: boolean;
	/** The status itself; when given, the flags are not read. */
	status?: AsyncStatus;
	/** Loads the data again; a promise keeps «Reintentar» busy until it settles. */
	onRetry?: () => unknown;
}

/**
 * What an area shows for the state of its data. A status given wins; otherwise
 * the error wins over the loading (retrying is the one useful thing while another
 * load is still on its way), the loading over the empty, and the content is shown
 * only when none of them holds.
 *
 * @example
 * ```ts
 * asyncStatus({ isLoading: true }); // 'loading'
 * asyncStatus({ error, isLoading: true }); // 'error'
 * ```
 *
 * @param state - the status, or the flags of a hook
 *
 * @returns the status to show
 */
export const asyncStatus = ({
	error,
	isEmpty,
	isLoading,
	status,
}: AsyncState): AsyncStatus => {
	if (status) return status;
	if (error !== undefined && error !== null && error !== false)
		return 'error';
	if (isLoading) return 'loading';

	return isEmpty ? 'empty' : 'ready';
};
