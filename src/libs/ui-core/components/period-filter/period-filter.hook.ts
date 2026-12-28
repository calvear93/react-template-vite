import { type FocusEvent, type RefObject, useState } from 'react';
import { useControllableState } from '../../internal/use-controllable-state.hook.ts';
import { useFormReset } from '../../internal/use-form-reset.hook.ts';
import { type DateRange } from '../calendar/calendar.model.ts';
import {
	isSamePeriod,
	shownPeriod,
	wholePeriod,
} from './period-filter.model.ts';

/**
 * The behaviour of a PeriodFilter: the period of the person, told once it is whole or
 * cleared, and the one the field shows while they have none.
 *
 * @param options - the period, the one for none, the text input and the handlers of the parent
 *
 * @returns the period of the person, the one the field shows, and the handlers of the field
 */
export const usePeriodFilter = ({
	defaultValue,
	input,
	onBlur,
	onFocus,
	onValueChange,
	value,
	whenEmpty,
}: {
	defaultValue: DateRange | undefined;
	input: RefObject<HTMLInputElement | null>;
	onBlur: ((event: FocusEvent<HTMLInputElement>) => void) | undefined;
	onFocus: ((event: FocusEvent<HTMLInputElement>) => void) | undefined;
	onValueChange: ((value: DateRange) => void) | undefined;
	value: DateRange | undefined;
	whenEmpty: DateRange | undefined;
}) => {
	const first = wholePeriod(defaultValue);
	const [chosen, setChosen] = useControllableState({
		defaultValue: first,
		onChange: onValueChange,
		value: value && wholePeriod(value),
	});
	// in the field, or out of it with something that is not a period: what they write stays
	const [isEditing, setIsEditing] = useState(false);

	const choose = (period: DateRange) => {
		if (!isSamePeriod(period, chosen)) setChosen(period);
	};

	useFormReset(input, () => {
		setIsEditing(false);
		choose(first);
	});

	return {
		choose,
		chosen,
		/** What the field goes back to with its form. */
		first: shownPeriod({ chosen: first, isEditing: false, whenEmpty }),
		shown: shownPeriod({ chosen, isEditing, whenEmpty }),
		handleBlur: (event: FocusEvent<HTMLInputElement>) => {
			onBlur?.(event);
			setIsEditing(
				event.target.value !== '' && !event.target.validity.valid,
			);
		},
		// the period for none is not theirs to edit: what they type finds the field empty
		handleFocus: (event: FocusEvent<HTMLInputElement>) => {
			onFocus?.(event);
			setIsEditing(true);
		},
	};
};
