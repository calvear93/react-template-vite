import {
	type ClipboardEvent,
	type KeyboardEvent,
	type RefObject,
	useEffect,
	useState,
} from 'react';
import { useControllableState } from '../../internal/use-controllable-state.hook.ts';
import { useFormReset } from '../../internal/use-form-reset.hook.ts';
import { addTags, splitTags, type TagsRefusals } from './tags-input.model.ts';

/**
 * The behaviour of a TagsInput: the tags, the text being typed, why the last tag
 * was refused and what was last added or removed (for a live region). Enter or a
 * comma adds what was typed, and so does leaving the box; Backspace in an empty
 * box removes the last tag; a paste with commas, semicolons or lines adds each
 * part, giving back to the box what it refused.
 *
 * @param options - the value, its limits, the texts and the box
 *
 * @returns the state and the handlers of the box
 */
export const useTagsInput = ({
	announce,
	area,
	defaultValue,
	disabled,
	input,
	maxTags,
	onValueChange,
	refusals,
	validate,
	value,
}: UseTagsInputOptions) => {
	const [tags, setTags] = useControllableState({
		defaultValue,
		onChange: onValueChange,
		value,
	});
	const [text, setText] = useState('');
	const [message, setMessage] = useState<string>();
	const [announcement, setAnnouncement] = useState('');

	// a press on the box around the tags puts the caret in it, as in a field
	useEffect(() => {
		const node = area.current;

		if (!node || disabled) return;

		const handleMouseDown = (event: MouseEvent) => {
			const target = event.target as Element;

			if (target === input.current || target.closest('button')) return;

			event.preventDefault();
			input.current?.focus();
		};

		node.addEventListener('mousedown', handleMouseDown);

		return () => node.removeEventListener('mousedown', handleMouseDown);
	}, [area, disabled, input]);

	// a reset form («Clear») puts back its first tags and empties the box
	useFormReset(input, () => {
		setText('');
		setMessage(undefined);
		setTags(defaultValue);
	});

	/** Adds tags; whatever it refused goes back to the box (or `keep`), with why. */
	const add = (
		candidates: readonly string[],
		{
			keep,
			skipDuplicates = false,
		}: { keep: string; skipDuplicates?: boolean },
	) => {
		const result = addTags(tags, candidates, {
			maxTags,
			refusals,
			skipDuplicates,
			validate,
		});

		setMessage(result.message);
		setText(result.left.length > 0 ? result.left.join(', ') : keep);

		if (result.added.length === 0) return;

		setTags(result.tags);
		setAnnouncement(announce.added(result.added));
	};

	const remove = (tag: string) => {
		setTags(tags.filter((item) => item !== tag));
		setMessage(undefined);
		setAnnouncement(announce.removed(tag));
	};

	const commit = () => {
		const typed = text.trim();

		if (typed) add([typed], { keep: '' });
	};

	const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
		if (event.key === ',' || (event.key === 'Enter' && text.trim())) {
			// a comma never goes in a tag; Enter with nothing typed is its form's
			event.preventDefault();
			commit();
		} else if (event.key === 'Backspace' && text === '') {
			const last = tags.at(-1);

			if (last !== undefined) remove(last);
		}
	};

	const handlePaste = (event: ClipboardEvent<HTMLInputElement>) => {
		const pasted = event.clipboardData.getData('text');

		// one word is pasted as it is typed
		if (!/[\n\r,;]/u.test(pasted)) return;

		event.preventDefault();
		add(splitTags(pasted), { keep: text, skipDuplicates: true });
	};

	const handleTextChange = (next: string) => {
		setText(next);
		setMessage(undefined);
	};

	return {
		announcement,
		commit,
		handleKeyDown,
		handlePaste,
		handleTextChange,
		message,
		remove: disabled ? undefined : remove,
		tags,
		text,
	};
};

export interface UseTagsInputOptions {
	/** The box around the tags and the input: a press on it goes to the input. */
	area: RefObject<HTMLDivElement | null>;
	defaultValue: readonly string[];
	/** The box the person types in. */
	input: RefObject<HTMLInputElement | null>;
	refusals: TagsRefusals;
	/** What the live region says when tags go in or out. */
	announce: {
		added: (tags: readonly string[]) => string;
		removed: (tag: string) => string;
	};
	disabled?: boolean;
	maxTags?: number;
	value?: readonly string[];
	onValueChange?: (tags: readonly string[]) => void;
	validate?: (tag: string) => string | undefined;
}
