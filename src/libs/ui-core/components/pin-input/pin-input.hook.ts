import {
	type ChangeEvent,
	type ClipboardEvent,
	type FocusEvent,
	type KeyboardEvent,
	useLayoutEffect,
	useRef,
	useState,
} from 'react';
import { type UiTexts } from '../../i18n/en.ts';
import { useControllableState } from '../../internal/use-controllable-state.hook.ts';
import { useFormReset } from '../../internal/use-form-reset.hook.ts';
import { useValidity } from '../../internal/use-validity.hook.ts';

/** What a PinInput says when its code is missing or half typed. */
export type PinInputMessages = UiTexts['pinMessages'];

/** What each kind of code leaves out: every character but those it takes, one per box. */
const OTHERS = {
	alphanumeric: /[^\da-z]/giu,
	numeric: /\D/gu,
};

/**
 * What of a text a code takes: the characters of its kind, letters in capitals, as
 * many as it has boxes.
 *
 * @param text - what was typed, pasted or filled
 * @param type - the kind of code
 * @param length - how many boxes
 *
 * @returns the characters taken
 */
export const cleanCode = (
	text: string,
	type: keyof typeof OTHERS,
	length: number,
) => text.replaceAll(OTHERS[type], '').toLocaleUpperCase('es').slice(0, length);

/**
 * The behaviour of a PinInput: the code, always without gaps (a box is filled only
 * after the ones before it), the box that has the focus, the keys and the paste,
 * and whether the code is complete for its form.
 *
 * @param options - the code and what hears it
 *
 * @returns the code, the refs of the boxes and the handlers of each box
 */
export const usePinInput = ({
	defaultValue,
	length,
	messages,
	onComplete,
	onValueChange,
	required,
	type,
	value,
}: UsePinInputOptions) => {
	const boxes = useRef<(HTMLInputElement | null)[]>([]);
	// the first box speaks for the code to its form: its validity, its reset
	const first = useRef<HTMLInputElement>(null);
	const [isChecked, setIsChecked] = useState(false);
	const [code, setCode] = useControllableState({
		defaultValue: cleanCode(defaultValue, type, length),
		onChange: onValueChange,
		value: value === undefined ? undefined : cleanCode(value, type, length),
	});
	// the code just written: a focus moved before the next render reads it, not the old one
	const latest = useRef(code);

	useLayoutEffect(() => {
		latest.current = code;
	}, [code]);

	const problem =
		(required && code.length === 0 && messages.required) ||
		(code.length > 0 && code.length < length
			? messages.incomplete(length)
			: undefined);

	useValidity(first, problem);

	// a reset form («Clear») brings back the code it started with
	useFormReset(first, () => {
		setIsChecked(false);
		setCode(cleanCode(defaultValue, type, length));
	});

	/** The box a focus may land on: none past the first empty one. */
	const reachable = (index: number) =>
		Math.max(0, Math.min(index, latest.current.length, length - 1));

	const focus = (index: number) => {
		const target = boxes.current[reachable(index)];

		target?.focus();
		target?.select();
	};

	/** Writes the code and moves the focus to the box at `index` of the new code. */
	const write = (next: string, index: number) => {
		latest.current = next;
		setCode(next);

		if (next.length === length) {
			setIsChecked(false);

			if (next !== code) onComplete?.(next);
		}

		focus(index);
	};

	/** The code with `count` characters taken out at `index`, the next ones moving back. */
	const without = (index: number, count = 1) =>
		code.slice(0, index) + code.slice(index + count);

	/** Puts `text` into the code from the box at `index`, over what was there. */
	const put = (index: number, text: string) => {
		const start = Math.min(index, code.length);

		write(
			(
				code.slice(0, start) +
				text +
				code.slice(start + text.length)
			).slice(0, length),
			start + text.length,
		);
	};

	const handleChange = (
		index: number,
		event: ChangeEvent<HTMLInputElement>,
	) => {
		const old = code[index] ?? '';
		let typed = cleanCode(event.target.value, type, length);

		// the old character stays beside a new one when the box was not selected
		if (old && typed.length === 2 && typed.includes(old))
			typed = typed.startsWith(old) ? typed.slice(1) : typed.slice(0, 1);

		// a character the code does not take changes nothing: the box keeps its own
		if (typed) put(index, typed);
		else if (event.target.value === '') write(without(index), index);
	};

	const handleKeyDown = (
		index: number,
		event: KeyboardEvent<HTMLInputElement>,
	) => {
		const moves: Record<string, () => void> = {
			ArrowLeft: () => focus(index - 1),
			ArrowRight: () => focus(index + 1),
			End: () => focus(length - 1),
			Home: () => focus(0),
			Backspace: () => {
				if (code[index]) write(without(index), index);
				else if (index > 0) write(without(index - 1), index - 1);
			},
			Delete: () => {
				if (code[index]) write(without(index), index);
			},
		};
		const move = moves[event.key];

		if (!move) return;

		event.preventDefault();
		move();
	};

	const handlePaste = (
		index: number,
		event: ClipboardEvent<HTMLInputElement>,
	) => {
		const text = cleanCode(
			event.clipboardData.getData('text'),
			type,
			length,
		);

		event.preventDefault();

		if (!text) return;

		// a whole code goes from the first box, wherever it was pasted
		put(text.length === length ? 0 : index, text);
	};

	const handleFocus = (
		index: number,
		event: FocusEvent<HTMLInputElement>,
	) => {
		if (reachable(index) === index) event.target.select();
		else focus(index);
	};

	/** Once the focus leaves the boxes, a half typed code says so. */
	const handleBlur = (event: FocusEvent<HTMLElement>) => {
		if (!event.currentTarget.contains(event.relatedTarget))
			setIsChecked(Boolean(problem));
	};

	return {
		boxes,
		code,
		first,
		handleBlur,
		handleChange,
		handleFocus,
		handleKeyDown,
		handlePaste,
		message: isChecked ? problem || undefined : undefined,
		showMessage: () => setIsChecked(true),
	};
};

export interface UsePinInputOptions {
	defaultValue: string;
	length: number;
	messages: PinInputMessages;
	required: boolean;
	type: keyof typeof OTHERS;
	value: string | undefined;
	onComplete?: (code: string) => void;
	onValueChange?: (code: string) => void;
}
