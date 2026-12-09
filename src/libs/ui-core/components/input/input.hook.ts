import { type ChangeEvent, type ComponentProps, useRef, useState } from 'react';
import { useFormReset } from '../../internal/use-form-reset.hook.ts';
import { writeInput } from '../../internal/write-input.ts';

/** Whether a value of an input is some text. */
const isText = (value: ComponentProps<'input'>['value']) =>
	value !== undefined && String(value) !== '';

/**
 * What an Input needs to clear itself: whether it has text (the one it is given
 * when controlled, the one typed in it otherwise, its first one again once its form
 * is reset) and the action that empties it. Emptying writes in the input as a key
 * does, so its `onChange`, a parent that controls it and its form hear of it; the
 * focus goes back to the input, since the button that had it is gone.
 *
 * @param options - the value props of the input and its `onChange`
 *
 * @returns the ref of the input, whether it has text, its change handler and the action
 */
export const useClearableInput = ({
	defaultValue,
	onChange,
	value,
}: Pick<ComponentProps<'input'>, 'defaultValue' | 'onChange' | 'value'>) => {
	const input = useRef<HTMLInputElement>(null);
	const [isTyped, setIsTyped] = useState(isText(defaultValue));

	// a reset puts the first text back without an event of the input
	useFormReset(input, () => setIsTyped(isText(defaultValue)));

	return {
		hasText: value === undefined ? isTyped : isText(value),
		input,
		clear: () => {
			if (!input.current) return;

			writeInput(input.current, '');
			input.current.focus();
		},
		handleChange: (event: ChangeEvent<HTMLInputElement>) => {
			setIsTyped(event.target.value !== '');
			onChange?.(event);
		},
	};
};
