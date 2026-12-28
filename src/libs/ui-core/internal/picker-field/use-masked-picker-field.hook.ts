import {
	type ChangeEvent,
	type FocusEvent,
	type KeyboardEvent,
	type RefObject,
	useRef,
	useState,
} from 'react';
import { insertedRange } from '../inserted-range.ts';
import { undoChange } from '../undo-change.ts';
import { useFormReset } from '../use-form-reset.hook.ts';
import { useMaskedCaret } from '../use-masked-caret.hook.ts';
import { usePanelDismiss } from '../use-panel-dismiss.hook.ts';

const isDigit = (character: string) => /\d/u.test(character);

const digitsOf = (text: string) => text.replaceAll(/\D/gu, '').length;

/** What a field of digits needs to know of the value it is for (a date, a time). */
export interface MaskedPickerFieldOptions<Problem extends string> {
	/** The value at first, uncontrolled, and what a reset of the form puts back. */
	defaultValue: string | undefined;
	/** As many digits as the value has: a full field takes no more. */
	digits: number;
	/** The text input: its caret is kept, its form is heard, and it gets the focus back. */
	input: RefObject<HTMLInputElement | null>;
	onChange: ((event: ChangeEvent<HTMLInputElement>) => void) | undefined;
	onKeyDown: ((event: KeyboardEvent<HTMLInputElement>) => void) | undefined;
	onValueChange: ((value: string) => void) | undefined;
	/** What holds the field and its panel: a press or a focus out of it closes the panel. */
	root: RefObject<HTMLElement | null>;
	/** The value, controlled ('' for none). */
	value: string | undefined;
	/** Told at each text of the person with nothing wrong in it: a whole value, or '' for none. */
	onSettle?: ((value: string) => void) | undefined;
	/**
	 * Shapes what was typed or pasted (its separators, its colon); `inserted` is where
	 * that is in the text. It may follow the locale: the one of the render is used.
	 */
	mask: (typed: string, inserted: { end: number; start: number }) => string;
	/** The value a text says ('' while it says none), or what is wrong with it. */
	read: (text: string) => { value: string; problem?: Problem };
	/** A value as the field writes it (in the locale of the render, as `mask`). */
	show: (value: string | undefined) => string;
}

/**
 * The behaviour DatePicker and TimePicker share: a field of digits that shapes
 * itself as they come, and a panel to pick the value in. It holds the text of the
 * field and the value that text says, what is wrong with it once the field is
 * left (`problem`: never while it is being typed), the panel open or closed, and
 * tells the value to the parent and its form.
 *
 * A full field takes no more: a key or a paste that does not fit is refused whole.
 * A reset of the form puts the first value back. Alt + ArrowDown opens the panel;
 * Escape closes it and gives the focus back to the field, and so does a pick; a
 * press or a focus elsewhere closes it.
 *
 * What a date or a time has of its own (how it is read and written, its mask,
 * its messages) comes from its hook, which calls this one.
 *
 * @param options - the value, how to read, write and shape it, the elements involved and the handlers of the parent
 *
 * @returns the state of the field and of its panel, and their handlers
 */
export const useMaskedPickerField = <Problem extends string>({
	defaultValue,
	digits,
	input,
	mask,
	onChange,
	onKeyDown,
	onSettle,
	onValueChange,
	read,
	root,
	show,
	value,
}: MaskedPickerFieldOptions<Problem>) => {
	const isEdited = useRef(false);
	const [text, setText] = useState(() => show(value ?? defaultValue));
	const [lastValue, setLastValue] = useState(value);
	const [isChecked, setIsChecked] = useState(false);
	const [isOpen, setIsOpen] = useState(false);
	// the caret after the same number of digits it had before the mask shaped the text
	const keepCaret = useMaskedCaret(input, text, isDigit);
	const current = read(text);

	// a new value from outside replaces what was typed, unless it says the same
	if (value !== lastValue) {
		setLastValue(value);

		if (value !== undefined && value !== current.value)
			setText(show(value));
	}

	const dismiss = usePanelDismiss({
		isOpen,
		root,
		close: () => setIsOpen(false),
	});

	const take = (nextText: string) => {
		const next = read(nextText);

		setText(nextText);

		// a message on screen follows the value; once gone, the next one waits for the blur
		if (!next.problem) setIsChecked(false);
		if (next.value !== current.value) onValueChange?.(next.value);
	};

	const settle = (nextText: string) => {
		const next = read(nextText);

		if (!next.problem) onSettle?.(next.value);
	};

	// a reset form («Limpiar») puts the field back to its first value
	useFormReset(input, () => {
		isEdited.current = false;
		take(show(defaultValue));
		setIsChecked(false);
	});

	const closeOnEscape = (event: KeyboardEvent) => {
		// only the panel closes: not the dialog the field may be in
		if (isOpen) dismiss.closeOnEscape(event, input.current);
	};

	return {
		closeOnEscape,
		isOpen,
		/** What is wrong with what the field holds now, left or not: what its form is told. */
		pending: current.problem,
		/** What is wrong with what the field holds, once it was left. */
		problem: isChecked ? current.problem : undefined,
		text,
		value: current.value,
		toggle: () => setIsOpen(!isOpen),
		/** The focus left the field and its panel: what was typed is checked once. */
		handleBlur: (event: FocusEvent) => {
			if (!dismiss.closeOnBlur(event) || !isEdited.current) return;

			isEdited.current = false;
			setIsChecked(Boolean(current.problem));
		},
		handleChange: (event: ChangeEvent<HTMLInputElement>) => {
			const { selectionEnd, selectionStart, value: typed } = event.target;

			// a full field takes no more: the key or the paste is refused whole, rather
			// than let in and the last digit of the value pushed out
			if (digitsOf(typed) > digits) {
				undoChange(event.target, text);

				return;
			}

			const masked = mask(
				typed,
				insertedRange(text, typed, selectionEnd),
			);

			isEdited.current = true;

			// a digit the mask put in (the zero of an hour) moves every other: the caret
			// goes to the end
			if (digitsOf(masked) <= digitsOf(typed))
				keepCaret(typed, selectionStart);

			take(masked);
			settle(masked);
			onChange?.(event);
		},
		handleKeyDown: (event: KeyboardEvent<HTMLInputElement>) => {
			onKeyDown?.(event);
			closeOnEscape(event);

			if (event.altKey && event.key === 'ArrowDown') {
				event.preventDefault();
				setIsOpen(true);
			}
		},
		/**
		 * Takes a text from the panel, as the field writes it; `done` closes the panel
		 * and gives the focus back to the field.
		 *
		 * @param picked - the text of the value picked, '' for none
		 * @param done - whether it is the last word: false keeps the panel open
		 */
		pick: (picked: string, done = true) => {
			isEdited.current = false;
			take(picked);
			settle(picked);
			setIsChecked(false);

			if (!done) return;

			setIsOpen(false);
			input.current?.focus();
		},
	};
};
