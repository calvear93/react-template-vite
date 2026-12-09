import { type ComponentProps, type ReactNode, type Ref, useId } from 'react';
import { type UiTexts } from '../../i18n/en.ts';
import { useTexts } from '../../i18n/texts.hook.ts';
import { cx } from '../../internal/cx.ts';
import { defined } from '../../internal/defined.ts';
import { Button } from '../button/Button.tsx';
import { EmptyState } from '../empty-state/EmptyState.tsx';
import { VisuallyHidden } from '../visually-hidden/VisuallyHidden.tsx';
import { type RepeaterDirection, useRepeater } from './repeater.hook.ts';
import styles from './Repeater.module.css';

/** What the template of a row gets to draw and change its item. */
export interface RepeaterRowContext<T> {
	/** Its place, from 0. */
	index: number;
	/** Its name («Contact 2»): the name of its group of fields. */
	label: string;
	/** Takes it away, asking first when the Repeater does. */
	remove: () => void;
	/** Puts another item in its place. */
	update: (item: T) => void;
}

interface RowProps {
	bodyRef: Ref<HTMLDivElement>;
	canRemove: boolean;
	children: ReactNode;
	label: string;
	removeLabel: string;
	rowRef: Ref<HTMLDivElement>;
	/** Its «Move up» / «Move down», when the rows can be moved. */
	moves?: {
		downLabel: string;
		upLabel: string;
		down?: () => void;
		up?: () => void;
	};
	onRemove: () => void;
}

const MOVE_ICONS = { down: 'arrow-down', up: 'arrow-up' } as const;

const Row = ({
	bodyRef,
	canRemove,
	children,
	label,
	moves,
	onRemove,
	removeLabel,
	rowRef,
}: RowProps) => {
	const titleId = useId();

	return (
		<li className={styles.item}>
			<div
				aria-labelledby={titleId}
				className={styles.row}
				ref={rowRef}
				role='group'
				tabIndex={-1}
			>
				<div className={styles.head}>
					<span className={styles.title} id={titleId}>
						{label}
					</span>
					<div className={styles.actions}>
						{moves &&
							(['up', 'down'] as const).map((direction) => (
								<Button
									data-move={direction}
									disabled={!moves[direction]}
									icon={MOVE_ICONS[direction]}
									iconOnly
									key={direction}
									onClick={moves[direction]}
									size='sm'
									variant='ghost'
								>
									{moves[`${direction}Label`]}
								</Button>
							))}
						<Button
							disabled={!canRemove}
							icon='trash'
							iconOnly
							onClick={onRemove}
							size='sm'
							variant='ghost'
						>
							{removeLabel}
						</Button>
					</div>
				</div>
				<div className={styles.body} ref={bodyRef}>
					{children}
				</div>
			</div>
		</li>
	);
};

/**
 * A list of items of one shape, as many as the person needs: the emergency
 * contacts of a worker, the witnesses of an accident, the diagnoses of a visit.
 * Each item is drawn by `renderItem`, in a group named by its place («Contact 2»)
 * with its «Remove» button; «Add» adds one made by `createItem`. Controlled:
 * its value is `items`, and it asks to change them through `onValueChange`.
 *
 * `min` keeps the first rows (their «Remove» disabled); `max` stops «Add» and
 * says why. A row added takes the focus in its first field; one removed leaves it
 * on the row that took its place (or the one before), and on «Add» when none
 * is left. `confirmRemove` asks before removing (all of them, or those it says
 * yes for: a row with data), through the dialogs of UiProvider.
 *
 * `reorderable` gives each row «Move up» / «Move down» (no dragging): the focus stays on
 * the button of the row moved (the other one once it reaches an end), and its new
 * place is said politely («Contact 2 moved to place 1 of 3»).
 *
 * @example
 * ```tsx
 * <Repeater label='Emergency contacts' items={contacts} onValueChange={setContacts}
 *   createItem={() => ({ id: crypto.randomUUID(), name: '', phone: '' })}
 *   getKey={(contact) => contact.id} max={3}
 *   labels={{ add: 'Add contact', item: (n) => `Contact ${n}` }}
 *   renderItem={(contact, { update }) => (
 *     <Field label='Name'>
 *       <Input value={contact.name}
 *         onChange={(event) => update({ ...contact, name: event.target.value })} />
 *     </Field>
 *   )} />
 * ```
 *
 * @returns repeater
 */
export const Repeater = <T,>({
	className,
	confirmRemove,
	createItem,
	empty,
	getKey,
	items,
	label,
	labels,
	max = Infinity,
	min = 0,
	onValueChange,
	renderItem,
	reorderable = false,
	...props
}: RepeaterProps<T>) => {
	const texts = { ...useTexts().repeater, ...defined(labels) };
	const hintId = useId();
	const {
		add,
		addButton,
		announcement,
		bodyRef,
		canAdd,
		canRemove,
		move,
		remove,
		rowRef,
	} = useRepeater({
		confirmRemove,
		createItem,
		getKey,
		items,
		max,
		min,
		onValueChange,
		texts,
	});

	return (
		<div
			aria-label={label}
			className={cx(styles.root, className)}
			role={label ? 'group' : undefined}
			{...props}
		>
			{items.length === 0 ? (
				(empty ?? <EmptyState compact title={texts.empty} />)
			) : (
				<ol className={styles.list}>
					{items.map((item, index) => {
						const key = getKey(item);
						const name = texts.item(index + 1);
						const moveTo = (direction: RepeaterDirection) => () =>
							move(index, direction, name);

						return (
							<Row
								bodyRef={bodyRef(key)}
								canRemove={canRemove}
								key={key}
								label={name}
								moves={
									reorderable
										? {
												downLabel: texts.moveDown(name),
												upLabel: texts.moveUp(name),
												down:
													index < items.length - 1
														? moveTo('down')
														: undefined,
												up:
													index > 0
														? moveTo('up')
														: undefined,
											}
										: undefined
								}
								onRemove={() => void remove(index, name)}
								removeLabel={texts.remove(name)}
								rowRef={rowRef(key)}
							>
								{renderItem(item, {
									index,
									label: name,
									remove: () => void remove(index, name),
									update: (next) =>
										onValueChange(
											items.map((current, position) =>
												position === index
													? next
													: current,
											),
										),
								})}
							</Row>
						);
					})}
				</ol>
			)}

			<div className={styles.footer}>
				<Button
					aria-describedby={canAdd ? undefined : hintId}
					disabled={!canAdd}
					icon='plus'
					onClick={add}
					ref={addButton}
					size='sm'
					variant='outlined'
				>
					{texts.add}
				</Button>
				{!canAdd && (
					<span className={styles.hint} id={hintId}>
						{texts.max(max)}
					</span>
				)}
			</div>

			{reorderable && (
				<VisuallyHidden role='status'>{announcement}</VisuallyHidden>
			)}
		</div>
	);
};

export interface RepeaterProps<T> extends Omit<
	ComponentProps<'div'>,
	'children' | 'onChange'
> {
	/** The items shown: the value of the list (controlled). */
	items: readonly T[];
	/** Asks before removing: every item, or those it says yes for. Needs UiProvider. */
	confirmRemove?: boolean | ((item: T) => boolean);
	/** What it shows without items. Default: a compact EmptyState. */
	empty?: ReactNode;
	/** Names the whole list for assistive technology (it becomes a group). */
	label?: string;
	/** Its texts: the button, the name of each row, the question. */
	labels?: Partial<UiTexts['repeater']>;
	/** How many items it may hold at most. */
	max?: number;
	/** How many items it keeps at least: their «Remove» disabled. */
	min?: number;
	/** Gives each row «Move up» / «Move down» to change its place (no dragging). */
	reorderable?: boolean;
	/** Makes the item «Add» adds. */
	createItem: () => T;
	/** A key of each item that never changes (an id), never its place. */
	getKey: (item: T) => string;
	/** The items after an add, a removal, a move or an update of one. */
	onValueChange: (items: T[]) => void;
	/** Draws the fields of one item. */
	renderItem: (item: T, row: RepeaterRowContext<T>) => ReactNode;
}
