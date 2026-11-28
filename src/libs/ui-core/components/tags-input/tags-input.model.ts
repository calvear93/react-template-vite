import { fold } from '../../internal/fold.ts';

/** What breaks a text pasted into tags: commas, semicolons and lines. */
const SEPARATORS = /[\n\r,;]+/u;

/**
 * The tags in a text pasted: cut at its commas, semicolons and lines, each one
 * trimmed, the empty ones left out.
 *
 * @example
 * ```ts
 * splitTags('uno, dos;\ntres,,'); // ['uno', 'dos', 'tres']
 * ```
 *
 * @param text - the text pasted
 *
 * @returns its tags, in order
 */
export const splitTags = (text: string) =>
	text
		.split(SEPARATORS)
		.map((piece) => piece.trim())
		.filter(Boolean);

/** What a TagsInput says when it refuses a tag. */
export interface TagsRefusals {
	duplicate: (tag: string) => string;
	max: (max: number) => string;
}

/** Tags added to a list: the list after it, what went in, and what was left out. */
export interface TagsAddition {
	/** The tags that went in, in order. */
	added: string[];
	/** The tags refused, to give back to the box. */
	left: string[];
	/** The list with the new tags. */
	tags: readonly string[];
	/** Why the first refused tag was left out. */
	message?: string;
}

/**
 * Adds tags to a list, each one once: a tag the list has already (accents and
 * case aside) is refused, or skipped with `skipDuplicates`; one `validate`
 * rejects, refused with its message; past `maxTags`, the rest are refused.
 *
 * @example
 * ```ts
 * addTags(['uno'], ['Uno', 'dos'], { refusals }); // tags ['uno', 'dos'], left ['Uno']
 * ```
 *
 * @param tags - the list
 * @param candidates - the tags to add, trimmed
 * @param options - the limits and the texts of a refusal
 *
 * @returns the list after it, and what was added and left out
 */
export const addTags = (
	tags: readonly string[],
	candidates: readonly string[],
	{
		maxTags = Number.POSITIVE_INFINITY,
		refusals,
		skipDuplicates = false,
		validate,
	}: {
		refusals: TagsRefusals;
		maxTags?: number;
		skipDuplicates?: boolean;
		validate?: (tag: string) => string | undefined;
	},
): TagsAddition => {
	const known = new Set(tags.map(fold));
	const next = [...tags];
	const added: string[] = [];
	const left: string[] = [];
	let message: string | undefined;

	const refuse = (tag: string, why: string) => {
		left.push(tag);
		message ??= why;
	};

	for (const tag of candidates) {
		if (known.has(fold(tag))) {
			if (!skipDuplicates) refuse(tag, refusals.duplicate(tag));

			continue;
		}

		if (next.length >= maxTags) {
			refuse(tag, refusals.max(maxTags));

			continue;
		}

		const invalid = validate?.(tag);

		if (invalid) {
			refuse(tag, invalid);

			continue;
		}

		known.add(fold(tag));
		next.push(tag);
		added.push(tag);
	}

	return { added, left, message, tags: next };
};
