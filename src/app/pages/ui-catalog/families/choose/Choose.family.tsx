import {
	BadgesExample,
	ComboboxExample,
	PeoplePickerExample,
	SelectsExample,
	TreeSelectExample,
} from './lists.examples.tsx';
import {
	CheckboxExample,
	OneLineSelectExample,
	RadioGroupExample,
	RatingExample,
	SliderExample,
	SliderRangeExample,
	SwitchExample,
} from './options.examples.tsx';
import { ViewExample } from './segments.examples.tsx';
import { TreeExample } from './tree.examples.tsx';

/**
 * One option or several, from a switch to a hierarchy.
 *
 * @returns examples of the family
 */
export const ChooseFamily = () => (
	<>
		<CheckboxExample />
		<RadioGroupExample />
		<SwitchExample />
		<ViewExample />
		<SliderExample />
		<SliderRangeExample />
		<RatingExample />
		<OneLineSelectExample />
		<SelectsExample />
		<BadgesExample />
		<ComboboxExample />
		<PeoplePickerExample />
		<TreeSelectExample />
		<TreeExample />
	</>
);
