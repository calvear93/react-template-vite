import { type RefObject, useLayoutEffect } from 'react';

/**
 * Tells the form what is wrong with a control that sends something other than its
 * text (InputRut, InputAmount, DatePicker, TimePicker send the value that text says,
 * or '' while it says none). A wrong text then stops the submit with its message,
 * as a native control does, instead of going as an empty value.
 *
 * @example
 * ```ts
 * useValidity(input, isValid ? undefined : 'RUT no válido');
 * ```
 *
 * @param control - the input the person types in
 * @param message - what is wrong with it; nothing while it is right
 */
export const useValidity = (
	control: RefObject<HTMLInputElement | null>,
	message: string | undefined,
) => {
	// before the effects: the hidden input tells of its value in one, and a FilterBar
	// that hears it checks the form at once
	useLayoutEffect(() => {
		control.current?.setCustomValidity(message ?? '');
	}, [control, message]);
};
