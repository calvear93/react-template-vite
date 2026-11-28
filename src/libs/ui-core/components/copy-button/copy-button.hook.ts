import { useEffect, useRef, useState } from 'react';

/** Where a copy stands: none yet, done, or refused by the browser. */
export type CopyState = 'copied' | 'failed' | 'idle';

/**
 * The behaviour of a CopyButton: copies `value` to the clipboard and keeps the
 * outcome for `timeout` ms, then goes back to `idle`. A press before that starts
 * the wait again. A browser without a clipboard (an insecure origin) fails like
 * one that refuses.
 *
 * @param options - value, timeout and callbacks
 * @returns the state and the function that copies
 */
export const useCopyButton = ({
	onCopied,
	onError,
	timeout,
	value,
}: UseCopyButtonOptions) => {
	const [state, setState] = useState<CopyState>('idle');
	const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

	useEffect(() => () => clearTimeout(timer.current), []);

	const settle = (outcome: Exclude<CopyState, 'idle'>) => {
		setState(outcome);
		clearTimeout(timer.current);
		timer.current = setTimeout(() => setState('idle'), timeout);
	};

	const copy = async () => {
		try {
			await navigator.clipboard.writeText(value);
		} catch (error) {
			settle('failed');
			onError?.(error);

			return;
		}

		// outside of the try: what onCopied throws is no failure of the clipboard
		settle('copied');
		onCopied?.(value);
	};

	return { copy, state };
};

export interface UseCopyButtonOptions {
	/** How long the outcome is shown, in ms. */
	timeout: number;
	/** The text copied. */
	value: string;
	/** Hears the text once it is in the clipboard. */
	onCopied?: (value: string) => void;
	/** Hears why the clipboard refused it. */
	onError?: (error: unknown) => void;
}
