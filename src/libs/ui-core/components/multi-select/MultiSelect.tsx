import { type UiTexts } from '../../i18n/en.ts';
import { useTexts } from '../../i18n/texts.hook.ts';
import { defined } from '../../internal/defined.ts';
import { type FieldControlProps } from '../../internal/field/use-field-control.hook.ts';
import {
	type ListItem,
	type ListPlaceholder,
} from '../../internal/listbox/listbox.model.ts';
import { ListPicker } from '../../internal/listbox/ListPicker.tsx';
import { useControllableState } from '../../internal/use-controllable-state.hook.ts';

const NONE: readonly string[] = [];

/**
 * Several options of a list at once: a field that opens its list, each option
 * with a box. Closed, it says what is picked in one line (the names, cut with an
 * ellipsis) and how many: the field never grows. Picking keeps the list open;
 * its foot counts what is picked and clears it (`clearable={false}` leaves the
 * count alone). The options may come in groups, which are only headings: a group
 * does not select its options. `searchable` adds a search box for a long list.
 *
 * An option (or the `placeholder`) may carry a `badge`: a short code in a Badge
 * ahead of its label in the list, hidden from readers. `compact` shows closed
 * only the badges of what is picked (at most three and a «+N»), or the
 * placeholder's while nothing is, with the labels as tooltip and for readers,
 * and opens a list as wide as its labels: for a narrow column of a table.
 *
 * Inside a Field it takes its label, hint and error; with a `name` its form gets
 * one value per option picked (`formData.getAll(name)`).
 *
 * @example
 * ```tsx
 * <Field label='Statuses'>
 *   <MultiSelect
 *     name='state'
 *     options={[
 *       { value: 'open', label: 'Open' },
 *       { value: 'review', label: 'In review' },
 *       { value: 'closed', label: 'Closed' },
 *     ]}
 *     value={states}
 *     onValueChange={setStates}
 *   />
 * </Field>
 *
 * // a narrow column: closed, only the codes of the sites picked
 * <MultiSelect
 *   aria-label='Sites'
 *   compact
 *   options={sites.map(({ code, name }) => ({ value: code, label: name, badge: { text: code } }))}
 *   placeholder={{ label: 'Every site', badge: { text: 'All' } }}
 * />
 * ```
 *
 * @returns multiple select
 */
export const MultiSelect = ({
	clearable = true,
	defaultValue = NONE,
	labels,
	onValueChange,
	placeholder,
	searchable = false,
	value,
	...props
}: MultiSelectProps) => {
	const [selected, setSelected] = useControllableState({
		defaultValue,
		onChange: onValueChange,
		value,
	});
	const texts = { ...useTexts().multiSelect, ...defined(labels) };

	return (
		<ListPicker
			{...props}
			clearable={clearable}
			multiple
			onReset={() => setSelected(defaultValue)}
			onValuesChange={setSelected}
			placeholder={placeholder ?? texts.placeholder}
			searchable={searchable}
			texts={texts}
			values={selected}
		/>
	);
};

export interface MultiSelectProps extends FieldControlProps {
	/** The options, or groups of them (`{ label, options }`). */
	options: readonly ListItem[];
	'aria-label'?: string;
	'aria-labelledby'?: string;
	className?: string;
	/** «Clear» in the foot of the list takes every option picked away. Default: true. */
	clearable?: boolean;
	/** Closed, only the badges of what is picked (or the placeholder's); the labels in its tooltip. */
	compact?: boolean;
	/** The values it starts with, and goes back to when its form is reset. */
	defaultValue?: readonly string[];
	disabled?: boolean;
	labels?: Partial<Omit<UiTexts['multiSelect'], 'placeholder'>>;
	/** The name the values are sent with, one per option picked. */
	name?: string;
	/** Shown while nothing is picked, a text or a label with its badge. Default: «Select…». */
	placeholder?: ListPlaceholder | string;
	/** A search box above the list, for a long one. */
	searchable?: boolean;
	size?: 'lg' | 'md' | 'sm';
	/** The values of the options picked, in the order of the list. Makes it controlled. */
	value?: readonly string[];
	onValueChange?: (values: readonly string[]) => void;
}
