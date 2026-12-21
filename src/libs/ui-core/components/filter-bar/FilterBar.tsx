import {
	type ChangeEvent,
	type ComponentProps,
	type ReactNode,
	type RefObject,
	type SubmitEvent,
	useEffect,
	useEffectEvent,
	useId,
	useRef,
} from 'react';
import { createPortal } from 'react-dom';
import { useLocale } from '../../format/locale.hook.ts';
import { formatNumber } from '../../format/number.ts';
import { type UiTexts } from '../../i18n/en.ts';
import { useTexts } from '../../i18n/texts.hook.ts';
import { counted } from '../../internal/counted.ts';
import { cx } from '../../internal/cx.ts';
import { defined } from '../../internal/defined.ts';
import { useDebouncedCallback } from '../../internal/use-debounced-callback.hook.ts';
import { Button } from '../button/Button.tsx';
import { Drawer } from '../drawer/Drawer.tsx';
import { VisuallyHidden } from '../visually-hidden/VisuallyHidden.tsx';
import {
	useFilterBarColumns,
	useFilterBarEnd,
	useFilterBarFold,
} from './filter-bar.hook.ts';
import styles from './FilterBar.module.css';

const TYPED = new Set([
	'email',
	'number',
	'password',
	'search',
	'tel',
	'text',
	'url',
]);

const isTyped = (target: EventTarget) =>
	target instanceof HTMLTextAreaElement ||
	(target instanceof HTMLInputElement && TYPED.has(target.type));

const isHidden = (target: EventTarget | null) =>
	target instanceof HTMLInputElement && target.type === 'hidden';

/** The values of a form as one text: what tells two sets of filters apart. */
const serialize = (data: FormData) => JSON.stringify([...data.entries()]);

/** The end of the bar, after the fields and out of the drawer: in sight, folded or not. */
const End = ({
	children,
	content,
	slot,
}: {
	children: ReactNode;
	content: RefObject<HTMLDivElement | null>;
	slot: RefObject<HTMLDivElement | null>;
}) =>
	children === undefined ? null : (
		<div className={styles.end} ref={slot}>
			<div className={styles.endContent} ref={content}>
				{children}
			</div>
		</div>
	);

/**
 * The filters of a list, as a form of uncontrolled fields: `onSubmit` gets their
 * values. With `autoSubmit` they apply by themselves: a select, a checkbox or a
 * picked date at once, a text once the typing stops, Enter at once (a filter
 * that is not right yet waits); the field
 * being typed in keeps the focus, and values that did not change since they were
 * last applied are not applied again. A reset button (`type='reset'`) clears and
 * applies.
 *
 * It lays its fields out in a grid; put it in its own Card above the DataTable.
 * `end` (actions on every filter, a note) goes after the fields: in the grid it
 * takes the rest of the last row when it fits there, else a row of its own, and
 * its content sits at the right; it never folds into the drawer.
 *
 * Filters that go together may go in a FilterGroup, under a small title: the bar then
 * has 1, 3 or 6 columns, and `groupVariant='box'` draws each group in a box.
 *
 * Where it is narrow (under `foldBelow` px of its own width, a phone) the fields
 * fold behind one button, «Filters (2)», that opens a Drawer with the same
 * fields, «Clear» and «Apply»; `activeCount` is how many filters are active,
 * which only the page knows. The fields are the same ones, moved: they keep what
 * was typed, and a submit or a reset button among them is left out of the drawer
 * (its own take their place). Wide, nothing changes.
 *
 * @example
 * ```tsx
 * <FilterBar autoSubmit activeCount={2}
 *   onSubmit={(data) => setFilters(Object.fromEntries(data))}>
 *   <Field label='Search'><Input name='q' type='search' /></Field>
 *   <Field label='Status'><Select name='state' options={states} placeholder='All' /></Field>
 *   <Button type='reset' variant='ghost' size='sm'>Clear</Button>
 * </FilterBar>
 * ```
 *
 * @returns filter form
 */
export const FilterBar = ({
	activeCount = 0,
	autoSubmit = false,
	children,
	className,
	delay = 400,
	end,
	foldBelow = 480,
	groupVariant = 'plain',
	labels,
	layout = 'grid',
	onSubmit,
	...props
}: FilterBarProps) => {
	const texts = { ...useTexts().filterBar, ...defined(labels) };
	const { locale } = useLocale();
	const form = useRef<HTMLFormElement>(null);
	const applied = useRef<string>(undefined);
	const countId = useId();
	const { away, home, host, isFolded, isOpen, setIsOpen } = useFilterBarFold({
		foldBelow,
		form,
		hostClassName: styles.host ?? '',
	});

	// before the end, which is placed in these columns
	useFilterBarColumns({ form, host, isFolded, layout });

	const { content: endContent, end: endSlot } = useFilterBarEnd({
		form,
		host,
		isFolded,
		layout,
		present: end !== undefined,
	});

	/**
	 * Applies the filters by themselves, unless they are the ones already applied. A
	 * filter half typed (a date, an ID) waits until it is right: it is not applied as
	 * none, and Enter says what is wrong with it.
	 */
	const apply = () => {
		const node = form.current;

		if (
			node?.checkValidity() &&
			serialize(new FormData(node)) !== applied.current
		)
			node.requestSubmit();
	};

	const typed = useDebouncedCallback(apply, delay);

	// a composite control (DatePicker, Combobox) tells of its new value from its
	// hidden input, with a native event React does not turn into `onChange`
	const applyHidden = useEffectEvent((event: Event) => {
		if (isHidden(event.target)) apply();
	});

	useEffect(() => {
		const node = form.current;

		if (!autoSubmit || !node) return;

		// the list starts with the filters as they are: not something to apply
		applied.current ??= serialize(new FormData(node));

		const handleHiddenChange = (event: Event) => applyHidden(event);

		node.addEventListener('change', handleHiddenChange);

		return () => node.removeEventListener('change', handleHiddenChange);
	}, [autoSubmit]);

	const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
		const data = new FormData(event.currentTarget);

		event.preventDefault();
		typed.cancel();
		applied.current = serialize(data);
		onSubmit(data);

		// applied from the drawer (its button, or Enter in a field): done with it
		if (!autoSubmit) setIsOpen(false);
	};

	/** «Apply» of the drawer: a filter that is not right says so, and the drawer stays. */
	const handleApply = () => {
		const node = form.current;

		if (!node) return;

		if (!node.checkValidity()) {
			node.reportValidity();

			return;
		}

		// by themselves they are applied already, unless a text is still waiting
		if (autoSubmit) apply();
		else node.requestSubmit();

		setIsOpen(false);
	};

	const handleChange = (event: ChangeEvent<HTMLFormElement>) => {
		if (!autoSubmit) return;

		if (isTyped(event.target)) typed.run();
		else apply();
	};

	return (
		<form
			{...props}
			className={cx(
				styles.root,
				styles[layout],
				isFolded && styles.folded,
				className,
			)}
			data-folded={isFolded || undefined}
			data-groups={groupVariant === 'box' ? 'box' : undefined}
			onChange={handleChange}
			onReset={() => {
				// the fields are cleared after this event: apply once they are
				if (autoSubmit) setTimeout(apply);
			}}
			onSubmit={handleSubmit}
			ref={form}
			role='search'
		>
			{isFolded && (
				<>
					<Button
						aria-describedby={activeCount > 0 ? countId : undefined}
						aria-expanded={isOpen}
						aria-haspopup='dialog'
						icon='filter'
						onClick={() => setIsOpen(true)}
						size='sm'
						variant='outlined'
					>
						{texts.open(
							activeCount,
							formatNumber(activeCount, locale),
						)}
					</Button>
					{activeCount > 0 && (
						<VisuallyHidden id={countId}>
							{counted(texts.active, activeCount, locale)}
						</VisuallyHidden>
					)}
				</>
			)}

			{/* where the fields are while the drawer is not there: out of sight when folded,
			    and still fields of the form */}
			<div className={styles.fields} hidden={isFolded} ref={home} />
			{createPortal(children, host)}

			{/* after the fields and out of the drawer: in sight, folded or not */}
			<End content={endContent} slot={endSlot}>
				{end}
			</End>

			{/* inside the form (a native dialog, no portal): its fields and buttons are the form's */}
			{isFolded && (
				<Drawer
					footer={
						<>
							<Button type='reset' variant='ghost'>
								{texts.clear}
							</Button>
							<Button onClick={handleApply}>{texts.apply}</Button>
						</>
					}
					onOpenChange={setIsOpen}
					open={isOpen}
					size='sm'
					title={texts.title}
				>
					<div className={styles.sheet} ref={away} />
				</Drawer>
			)}
		</form>
	);
};

export interface FilterBarProps extends Omit<
	ComponentProps<'form'>,
	'onChange' | 'onReset' | 'onSubmit' | 'role'
> {
	/**
	 * How many filters are active (the page knows; a default is not one): counted in the button
	 * of the folded bar, and said to assistive technology.
	 */
	activeCount?: number;
	/** The filters apply as they change, without a submit button. */
	autoSubmit?: boolean;
	/** How long the typing must stop before a text applies, in milliseconds. */
	delay?: number;
	/**
	 * After the fields, at the right: the rest of their last row when it fits there,
	 * else a row of its own (and next to the button of the folded bar).
	 */
	end?: ReactNode;
	/**
	 * The width of its own, in px, under which the fields fold behind a button that opens them
	 * in a Drawer. `0`: never.
	 */
	foldBelow?: number;
	/**
	 * How every FilterGroup of a `grid` is drawn: `plain`, its title over the fields, or `box`,
	 * its title on the line around them.
	 */
	groupVariant?: 'box' | 'plain';
	/** The texts of the folded bar. */
	labels?: Partial<UiTexts['filterBar']>;
	/** `grid`: fields in columns of their own width; `row`: one row, the first field takes the rest. */
	layout?: 'grid' | 'row';
	/** Called with the values of the filters. */
	onSubmit: (data: FormData) => void;
}
