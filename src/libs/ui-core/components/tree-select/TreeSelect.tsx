import { type RefObject, useRef } from 'react';
import { formatNumber } from '../../format/number.ts';
import { type UiTexts } from '../../i18n/en.ts';
import { useTexts } from '../../i18n/texts.hook.ts';
import { Icon } from '../../icon/Icon.tsx';
import { cx } from '../../internal/cx.ts';
import { defined } from '../../internal/defined.ts';
import {
	type FieldControlProps,
	useFieldControl,
} from '../../internal/field/use-field-control.hook.ts';
import { HiddenInput } from '../../internal/hidden-input/HiddenInput.tsx';
import { plural } from '../../internal/plural.ts';
import { Popup } from '../../internal/popup/Popup.tsx';
import { useControllableState } from '../../internal/use-controllable-state.hook.ts';
import { useFormReset } from '../../internal/use-form-reset.hook.ts';
import { Button } from '../button/Button.tsx';
import { Highlight } from '../highlight/Highlight.tsx';
import { type TreeNode } from '../tree/tree.model.ts';
import { Tree } from '../tree/Tree.tsx';
import { useTreeSelect } from './tree-select.hook.ts';
import control from '../../internal/control/control.module.css';
import picker from '../../internal/listbox/ListPicker.module.css';
import styles from './TreeSelect.module.css';

const NONE: readonly string[] = [];

/** The width of the tree under a narrow field: its labels are long, and indented. */
const MIN_WIDTH = 384;

/** The values as the field keeps them: a list, of one or of several. */
const toList = (value: string | readonly string[] | undefined) => {
	if (value === undefined) return;
	if (typeof value === 'string') return value === '' ? NONE : [value];

	return value;
};

/** The values a field starts with, and goes back to on a reset: none when none were given. */
const firstOf = (value: string | readonly string[] | undefined) =>
	toList(value) ?? NONE;

type Select = ReturnType<typeof useTreeSelect>;

/** The texts of a field: the kit's, those given, and its placeholder. */
const textsOf = (
	base: UiTexts['treeSelect'],
	labels: Partial<UiTexts['treeSelect']> | undefined,
	placeholder: string | undefined,
) => ({
	...base,
	...defined(labels),
	...(placeholder !== undefined && { placeholder }),
});

/** The button in the field that takes the choice away. */
const ClearButton = ({ label, select }: { label: string; select: Select }) => (
	<button
		aria-label={label}
		className={picker.clear}
		onClick={select.clear}
		type='button'
	>
		<Icon name='close' size='xs' />
	</button>
);

/** What the form gets: the node chosen, or one value per checked node. */
const FormValue = ({
	checkable,
	disabled,
	name,
	values,
}: {
	checkable: boolean;
	disabled: boolean;
	name: string | undefined;
	values: readonly string[];
}) =>
	name !== undefined && (
		<HiddenInput
			disabled={disabled}
			name={name}
			value={checkable ? values : values.join('')}
		/>
	);

/** What the field says: what is chosen in one line, and how many where several can be. */
const Summary = ({
	count,
	placeholder,
	summary,
}: {
	count: number;
	placeholder: string;
	summary: string;
}) => (
	<>
		<span
			className={picker.value}
			data-placeholder={summary === '' || undefined}
		>
			{summary || placeholder}
		</span>
		{count > 0 && (
			<span aria-hidden className={picker.count}>
				{count}
			</span>
		)}
	</>
);

/** The search box above the tree: what is typed leaves the matches, ↓ or Enter go to the first. */
const SearchBox = ({
	label,
	ref,
	select,
}: {
	label: string;
	ref: RefObject<HTMLInputElement | null>;
	select: Select;
}) => (
	<div className={picker.search}>
		<Icon name='search' size='sm' />
		<input
			aria-controls={select.treeId}
			aria-label={label}
			autoComplete='off'
			className={picker.searchInput}
			onChange={(event) => select.search(event.target.value)}
			placeholder={label}
			ref={ref}
			type='search'
			value={select.query}
		/>
	</div>
);

/** Draws the label of a node with what was searched marked; none without a search. */
const markIn = (query: string) =>
	query.trim() === ''
		? undefined
		: (node: TreeNode) => <Highlight query={query} text={node.label} />;

/**
 * The tree of the field, what was searched marked in it: one node is picked by a press,
 * Enter or Space before the tree hears it.
 */
const Branches = ({
	checkable,
	label,
	onValuesChange,
	pickParents,
	ref,
	select,
	values,
}: {
	checkable: boolean;
	label: string;
	pickParents: boolean | undefined;
	ref: RefObject<HTMLUListElement | null>;
	select: Select;
	values: readonly string[];
	onValuesChange: (values: readonly string[]) => void;
}) => (
	<div
		className={styles.tree}
		onClickCapture={select.handleClickCapture}
		onKeyDownCapture={select.handleKeyDownCapture}
		role='presentation'
	>
		{checkable ? (
			<Tree
				checkable
				checked={values}
				expanded={select.expanded}
				id={select.treeId}
				label={label}
				loadChildren={select.load}
				nodes={select.shown}
				onCheckedChange={onValuesChange}
				onExpandedChange={select.setExpanded}
				ref={ref}
				renderLabel={markIn(select.query)}
				source={select.source}
				startAt={select.startAt}
			/>
		) : (
			<Tree
				expanded={select.expanded}
				id={select.treeId}
				label={label}
				leavesOnly={!pickParents}
				loadChildren={select.load}
				nodes={select.shown}
				onExpandedChange={select.setExpanded}
				ref={ref}
				renderLabel={markIn(select.query)}
				selectable
				startAt={select.startAt}
				value={values[0] ?? null}
			/>
		)}
	</div>
);

/** The foot where several can be chosen: how many are, and the way to uncheck them all. */
const Foot = ({
	isEmpty,
	select,
	texts,
}: {
	isEmpty: boolean;
	select: Select;
	texts: UiTexts['treeSelect'];
}) => (
	<div className={picker.footer}>
		<span aria-live='polite'>
			{plural(select.named.length, ...texts.selected).replace(
				'{count}',
				formatNumber(select.named.length),
			)}
		</span>
		<Button
			disabled={isEmpty}
			onClick={select.clear}
			size='sm'
			variant='ghost'
		>
			{texts.clearAll}
		</Button>
	</div>
);

/**
 * A node of a hierarchy, picked in a field: the chapters of CIE-10, the units of
 * an organization. Closed, the field says what is chosen in one line (its whole
 * path on hover); open, the kit's `Tree` hangs under it, with a search box
 * (`searchable`) that keeps what has every word typed, in any order (accents and
 * case aside), with the nodes above it, opened, and ↓ or Enter go to the first match.
 * A press, Enter or Space on a node with nothing under it picks it and closes; on a
 * parent, it opens it (`pickParents` picks parents too, and their chevron opens
 * them). `checkable` gives each node a box instead and the tree
 * stays open, its foot counting what is checked (a checked parent stands for all
 * it holds, and is the one named). A node with `hasChildren` gets them from
 * `loadChildren` when it opens.
 *
 * Inside a Field it takes its label, hint and error; with a `name` its form gets
 * the value (with `checkable`, one per checked node, parents included).
 *
 * @example
 * ```tsx
 * <Field label='Diagnóstico'>
 *   <TreeSelect name='diagnosis' nodes={chapters} searchable value={code} onValueChange={setCode} />
 * </Field>
 * <Field label='Unidades'>
 *   <TreeSelect checkable name='units' nodes={units} loadChildren={loadUnits} />
 * </Field>
 * ```
 *
 * @returns field with its tree
 */
export const TreeSelect = ({
	checkable = false,
	className,
	clearable = false,
	defaultValue,
	disabled = false,
	labels,
	loadChildren,
	name,
	nodes,
	onValueChange,
	pickParents,
	placeholder,
	searchable = false,
	size = 'md',
	value,
	...props
}: TreeSelectProps) => {
	const root = useRef<HTMLDivElement>(null);
	const trigger = useRef<HTMLButtonElement>(null);
	const search = useRef<HTMLInputElement>(null);
	const tree = useRef<HTMLUListElement>(null);
	const texts = textsOf(useTexts().treeSelect, labels, placeholder);
	const { required, ...field } = useFieldControl(props);
	const first = firstOf(defaultValue);
	// one mode or the other, as its props say: the listener takes what that mode holds
	const tell = onValueChange as
		((value: string | readonly string[]) => void) | undefined;
	const [values, setValues] = useControllableState<readonly string[]>({
		defaultValue: first,
		value: toList(value),
		onChange: (next) => tell?.(checkable ? next : (next[0] ?? '')),
	});
	const select = useTreeSelect({
		checkable,
		loadChildren,
		nodes,
		onValuesChange: setValues,
		pickParents,
		root,
		search,
		searchable,
		tree,
		trigger,
		values,
	});
	const canClear = clearable && !disabled && values.length > 0;

	useFormReset(trigger, () => setValues(first));

	return (
		<div
			className={cx(picker.root, className)}
			onBlur={select.handleBlur}
			ref={root}
		>
			<button
				{...field}
				aria-controls={select.isOpen ? select.treeId : undefined}
				aria-expanded={select.isOpen}
				aria-haspopup='tree'
				aria-required={required}
				className={cx(control.control, control[size], picker.trigger)}
				data-clearable={canClear || undefined}
				disabled={disabled}
				onClick={select.toggle}
				onKeyDown={select.handleKeyDown}
				onKeyUp={select.handleKeyUp}
				ref={trigger}
				role='combobox'
				title={select.title}
				type='button'
			>
				<Summary
					count={checkable ? select.named.length : 0}
					placeholder={texts.placeholder}
					summary={select.summary}
				/>
			</button>

			{canClear && <ClearButton label={texts.clear} select={select} />}
			<Icon className={picker.indicator} name='chevron-down' size='sm' />

			<FormValue
				checkable={checkable}
				disabled={disabled}
				name={name}
				values={values}
			/>

			<Popup
				anchor={root}
				className={picker.popup}
				matchWidth
				maxHeight={400}
				minWidth={MIN_WIDTH}
				onKeyDown={select.handleKeyDown}
				onMouseDown={(event) => {
					// a press on the popup keeps the focus where it is; its search box takes it
					if (event.target !== search.current) event.preventDefault();
				}}
				open={select.isOpen}
			>
				{searchable && (
					<SearchBox
						label={texts.search}
						ref={search}
						select={select}
					/>
				)}

				<Branches
					checkable={checkable}
					label={texts.tree}
					onValuesChange={setValues}
					pickParents={pickParents}
					ref={tree}
					select={select}
					values={values}
				/>

				{select.shown.length === 0 && (
					<p className={picker.empty} role='status'>
						{texts.empty}
					</p>
				)}

				{checkable && (
					<Foot
						isEmpty={values.length === 0}
						select={select}
						texts={texts}
					/>
				)}
			</Popup>
		</div>
	);
};

interface TreeSelectOwnProps extends FieldControlProps {
	/** The roots of the hierarchy. */
	nodes: readonly TreeNode[];
	'aria-label'?: string;
	'aria-labelledby'?: string;
	className?: string;
	/** A button in the field takes the choice away. */
	clearable?: boolean;
	disabled?: boolean;
	/** Replaces some of its texts (`treeSelect` of the language). */
	labels?: Partial<UiTexts['treeSelect']>;
	/** The name the value is sent with. */
	name?: string;
	/** Shown while nothing is chosen. */
	placeholder?: string;
	/** A search box above the tree. */
	searchable?: boolean;
	size?: 'lg' | 'md' | 'sm';
	/** Brings the children of a node with `hasChildren`, the first time it opens. */
	loadChildren?: (
		node: TreeNode,
		signal: AbortSignal,
	) => Promise<readonly TreeNode[]>;
}

/** One node: its id, `''` for none. */
interface SingleProps {
	checkable?: false;
	/** The id it starts with, and goes back to when its form is reset. */
	defaultValue?: string;
	/** A parent can be picked too: a press on it picks it, and only its chevron opens it. */
	pickParents?: boolean;
	/** The id of the node chosen; `''` for none. Makes it controlled. */
	value?: string;
	onValueChange?: (value: string) => void;
}

/** Several nodes: every checked one, parents included. */
interface MultipleProps {
	checkable: true;
	defaultValue?: readonly string[];
	pickParents?: never;
	/** The checked ids, parents included. Makes it controlled. */
	value?: readonly string[];
	onValueChange?: (value: readonly string[]) => void;
}

export type TreeSelectProps = TreeSelectOwnProps &
	(MultipleProps | SingleProps);
