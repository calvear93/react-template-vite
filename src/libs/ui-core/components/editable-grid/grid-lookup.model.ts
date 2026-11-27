/** A lookup that failed (the network, the server), unlike `null`: nothing has that value. */
export const LOOKUP_FAILED = Symbol('lookup failed');

/** What is known of a value: its text, nothing has it, it failed, or it is being asked. */
export type LookupAnswer = string | typeof LOOKUP_FAILED | null | undefined;

/** How a value is asked: what answers it, and how many at once. */
export interface LookupSource {
	concurrency?: number;
	resolve: (value: string) => Promise<string | null | undefined>;
}

/** What a queued lookup gives once nobody shows its value any more. */
const SKIPPED = Symbol('lookup skipped');

/**
 * What the lookups of a grid found, each value asked once and a few at a time: a
 * sheet of hundreds of values pasted queues them. Only a value some cell shows is
 * asked (`watch`): one still in the queue when its last cell left the page is
 * skipped, and asked again if it comes back.
 *
 * @param onChange - runs when what is known of a value changes
 *
 * @returns the lookups
 */
export const createLookups = (onChange: () => void) => {
	const found = new Map<string, LookupAnswer>();
	const watched = new Map<string, number>();
	const waiting: (() => void)[] = [];
	let running = 0;
	let version = 0;
	let isConnected = true;

	const changed = () => {
		version++;

		if (isConnected) onChange();
	};

	const isWanted = (value: string) =>
		isConnected && (watched.get(value) ?? 0) > 0;

	// a free slot is taken now; otherwise the one that ends hands its slot over (running
	// stays), so a call that arrives in between can never take it too
	const limited = async (
		value: string,
		{ concurrency = 4, resolve: answer }: LookupSource,
	) => {
		if (running < Math.max(1, concurrency)) running++;
		else
			await new Promise<void>((resolve) => {
				waiting.push(resolve);
			});

		try {
			// nobody shows it any more, or it was said while it waited (`set`)
			if (!isWanted(value) || found.get(value) !== undefined)
				return SKIPPED;

			return await answer(value);
		} finally {
			const next = waiting.shift();

			if (next) next();
			else running--;
		}
	};

	const ask = async (value: string, source: LookupSource) => {
		// asked and not answered yet reads as it did before it was asked: nothing to tell
		found.set(value, undefined);

		let answer: Awaited<ReturnType<typeof limited>> | typeof LOOKUP_FAILED;

		try {
			answer = await limited(value, source);
		} catch {
			answer = LOOKUP_FAILED;
		}

		// said while it was asked (`set`): a late answer, or a late failure, never replaces it
		if (found.get(value) !== undefined) return;

		if (answer === SKIPPED) found.delete(value);
		else found.set(value, answer ?? null);

		changed();
	};

	return {
		/**
		 * Whether a value was asked (answered or not yet).
		 *
		 * @param value - the value
		 *
		 * @returns whether it is known or pending
		 */
		has: (value: string) => found.has(value),
		/**
		 * What is known of a value.
		 *
		 * @param value - the value
		 *
		 * @returns its text, `null` (nothing has it), the failure, or nothing while it is asked
		 */
		read: (value: string) => found.get(value),
		/** What is known changed that many times: what was read before may be stale. */
		version: () => version,
		/** The grid is in the page: its lookups run and tell. */
		connect: () => {
			isConnected = true;
		},
		/** The grid left the page: what waits is skipped, what arrives is not told. */
		disconnect: () => {
			isConnected = false;
		},
		/**
		 * Asks again what failed, the next time a cell shows it.
		 *
		 * @param value - one value; default, every one that failed
		 */
		retry: (value?: string) => {
			let isChanged = false;

			for (const [key, answer] of found) {
				if (answer !== LOOKUP_FAILED) continue;
				if (value !== undefined && key !== value) continue;

				found.delete(key);
				isChanged = true;
			}

			if (isChanged) changed();
		},
		/**
		 * Says what a value is without asking: it is known already. A lookup of it
		 * still on its way changes nothing when it arrives.
		 *
		 * @param value - the value
		 * @param text - its text, or `null` when nothing has it
		 */
		set: (value: string, text: string | null) => {
			found.set(value, text);
			changed();
		},
		/**
		 * A cell shows a value: it is asked unless it is known or pending.
		 *
		 * @param value - the value the cell shows
		 * @param source - how it is asked
		 *
		 * @returns what the cell calls when it stops showing it
		 */
		watch: (value: string, source: LookupSource) => {
			watched.set(value, (watched.get(value) ?? 0) + 1);

			if (!found.has(value)) void ask(value, source);

			return () => {
				const count = (watched.get(value) ?? 1) - 1;

				if (count > 0) watched.set(value, count);
				else watched.delete(value);
			};
		},
	};
};

export type GridLookups = ReturnType<typeof createLookups>;
