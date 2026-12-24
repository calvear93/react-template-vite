import { memo, type ReactNode, useId, useRef } from 'react';
import { type UiTexts } from '../../i18n/en.ts';
import { useTexts } from '../../i18n/texts.hook.ts';
import { Icon } from '../../icon/Icon.tsx';
import { Anchor } from '../../internal/anchor/Anchor.tsx';
import { cx } from '../../internal/cx.ts';
import { defined } from '../../internal/defined.ts';
import {
	LIST_WINDOW_THRESHOLD,
	type ListBlock,
	listLayoutOf,
	type ListPiece,
	listRows,
} from '../../internal/listbox/list-window.model.ts';
import { useListWindow } from '../../internal/listbox/use-list-window.hook.ts';
import { optionId } from '../../internal/listbox/use-listbox.hook.ts';
import { Modal } from '../../internal/modal/Modal.tsx';
import { useControllableState } from '../../internal/use-controllable-state.hook.ts';
import { useHotkeys } from '../../internal/use-hotkeys.hook.ts';
import { Highlight } from '../highlight/Highlight.tsx';
import { Kbd } from '../kbd/Kbd.tsx';
import { useCommandPalette } from './command-palette.hook.ts';
import {
	type CommandAction,
	type CommandGroup,
} from './command-palette.model.ts';
import styles from './CommandPalette.module.css';

type Texts = UiTexts['commandPalette'];

/** A result: its icon, its name with the search marked, its description and the link it goes by. */
const Result = ({
	id,
	action,
	index,
	isActive,
	onRun,
	position,
	query,
	size,
}: {
	id: string;
	action: CommandAction;
	index: number;
	isActive: boolean;
	query: string;
	/** Its place in its set, said once not every result is in the page. */
	position?: number;
	size?: number;
	onRun: (index: number) => void;
}) => (
	<div
		aria-disabled={action.disabled || undefined}
		aria-posinset={position}
		aria-selected={isActive}
		aria-setsize={size}
		className={styles.option}
		data-active={isActive || undefined}
		data-index={index}
		id={id}
		onMouseDown={(event) => {
			if (event.button === 0) onRun(index);
		}}
		role='option'
		tabIndex={-1}
	>
		{action.leading === undefined ? (
			action.icon && (
				<Icon className={styles.icon} name={action.icon} size='sm' />
			)
		) : (
			<span className={styles.leading}>{action.leading}</span>
		)}
		<span className={styles.text}>
			<span className={styles.label}>
				<Highlight query={query} text={action.label} />
			</span>
			{action.description && (
				<span className={styles.description}>{action.description}</span>
			)}
		</span>
		{action.href !== undefined && (
			// what takes the app there: clicked by the palette, never reached by Tab
			<Anchor
				aria-hidden
				className={styles.link}
				href={action.href}
				tabIndex={-1}
			/>
		)}
	</div>
);

/**
 * A result, memoized by hand like the options of a Listbox: the React Compiler keeps a
 * `.map` as a whole, and an arrow key would draw every result again to move one ring.
 */
const PaletteResult = memo(Result);

/** What is searched, the results under their headings and the keys it takes: mounted while open. */
const Palette = ({
	actions,
	className,
	onClose,
	texts,
}: {
	actions: readonly CommandAction[];
	texts: Texts;
	className?: string;
	onClose: () => void;
}) => {
	const listId = useId();
	const palette = useCommandPalette({ listId, actions, onClose });
	const hasResults = palette.results.length > 0;
	const list = useRef<HTMLDivElement>(null);
	const isLong = palette.results.length > LIST_WINDOW_THRESHOLD;
	const rows = isLong
		? listRows(
				palette.groups.map((group, at) => ({
					count: group.actions.length,
					group: at,
					heading: Boolean(group.label),
				})),
			)
		: [];
	const { rowHeight, window } = useListWindow(list, rows.length, isLong);
	const { run } = palette;

	const result = (index: number, position?: number, size?: number) => (
		<PaletteResult
			action={palette.results[index]!}
			id={optionId(listId, index)}
			index={index}
			isActive={index === palette.active}
			key={palette.results[index]!.id}
			onRun={run}
			position={position}
			query={palette.query}
			size={size}
		/>
	);

	const group = (at: number, item: CommandGroup, children: ReactNode) => (
		<div
			aria-labelledby={item.label ? `${listId}-group-${at}` : undefined}
			className={styles.group}
			key={item.label ?? ''}
			role={item.label ? 'group' : 'presentation'}
		>
			{item.label && (
				<div
					className={styles.heading}
					id={`${listId}-group-${at}`}
					role='presentation'
				>
					{item.label}
				</div>
			)}
			{children}
		</div>
	);

	/** A row of a long list of results, or the room of those that are not in the page. */
	const piece = (part: ListPiece, order: number) => {
		if (part.gap !== undefined)
			return (
				<div
					aria-hidden
					className={styles.gap}
					key={`gap-${order}`}
					style={{ blockSize: part.gap * rowHeight }}
				/>
			);

		const row = rows[part.row]!;

		// the heading is drawn by its group
		return row.heading
			? undefined
			: result(row.index!, row.position, row.size);
	};

	const block = (part: ListBlock, order: number) => {
		if (!('group' in part)) return piece(part, order);

		const item = palette.groups[part.group];

		return item && group(part.group, item, part.pieces.map(piece));
	};

	const results = isLong
		? listLayoutOf(rows, window, [
				rows.findIndex((row) => row.index === palette.active),
			]).map(block)
		: palette.groups.map((item, at) =>
				group(
					at,
					item,
					item.actions.map((_, offset) =>
						result(item.start + offset),
					),
				),
			);

	return (
		<div className={cx(styles.panel, className)}>
			<div className={styles.search}>
				<Icon className={styles.searchIcon} name='search' size='sm' />
				<input
					aria-activedescendant={
						palette.active >= 0
							? optionId(listId, palette.active)
							: undefined
					}
					aria-autocomplete='list'
					aria-controls={listId}
					aria-expanded={hasResults}
					aria-label={texts.search}
					autoComplete='off'
					className={styles.input}
					onChange={(event) =>
						palette.handleQueryChange(event.target.value)
					}
					onKeyDown={palette.handleKeyDown}
					placeholder={texts.placeholder}
					role='combobox'
					spellCheck={false}
					type='text'
					value={palette.query}
				/>
			</div>

			<div
				aria-label={texts.results}
				className={styles.list}
				data-pointed={palette.isPointed || undefined}
				hidden={!hasResults}
				id={listId}
				onMouseDown={(event) => {
					// the focus stays in the search while a result is pressed
					event.preventDefault();
				}}
				onPointerMove={palette.handlePointerMove}
				ref={list}
				role='listbox'
				tabIndex={-1}
			>
				{results}
			</div>

			<p className={styles.empty} role='status'>
				{hasResults ? '' : texts.empty(palette.query)}
			</p>

			<div className={styles.footer}>
				<span className={styles.hint}>
					<Kbd>↑</Kbd>
					<Kbd>↓</Kbd> {texts.move}
				</span>
				<span className={styles.hint}>
					<Kbd>Enter</Kbd> {texts.run}
				</span>
				<span className={styles.hint}>
					<Kbd>Esc</Kbd> {texts.close}
				</span>
			</div>
		</div>
	);
};

/**
 * A search over the pages and actions of the app, opened with a shortcut
 * (Ctrl + K, ⌘ K on an Apple system) from anywhere, a field included. What is
 * typed finds by name, description and keywords, accents and case aside, with the
 * matches marked; the results come under their headings. The arrows move, Enter
 * opens the page (`href`, through the router of the app) or runs the action
 * (`onSelect`), and the palette closes; Escape closes it too. It starts over each
 * time it opens.
 *
 * Mount it once, in the layout; it runs by itself, or controlled with `open` /
 * `onOpenChange` (a button in the header may open it too). `hotkey` changes the
 * shortcut, `false` leaves it without one.
 *
 * @example
 * ```tsx
 * <CommandPalette
 *   actions={[
 *     { id: 'workers', label: 'Trabajadores', href: '/workers', icon: 'users', group: 'Páginas' },
 *     { id: 'new', label: 'Nueva denuncia', icon: 'plus', onSelect: openForm },
 *   ]}
 * />
 * ```
 *
 * @returns command palette
 */
export const CommandPalette = ({
	actions,
	className,
	defaultOpen = false,
	hotkey = 'mod+k',
	labels,
	onOpenChange,
	open,
}: CommandPaletteProps) => {
	const texts = { ...useTexts().commandPalette, ...defined(labels) };
	const [isOpen, setIsOpen] = useControllableState({
		defaultValue: defaultOpen,
		onChange: onOpenChange,
		value: open,
	});

	useHotkeys([
		{
			editable: true,
			enabled: hotkey !== false,
			keys: hotkey || '',
			onPress: () => setIsOpen(!isOpen),
		},
	]);

	return (
		<Modal aria-label={texts.title} onOpenChange={setIsOpen} open={isOpen}>
			<Palette
				actions={actions}
				className={className}
				onClose={() => setIsOpen(false)}
				texts={texts}
			/>
		</Modal>
	);
};

export interface CommandPaletteProps {
	/** What it offers: pages (`href`) and actions (`onSelect`). */
	actions: readonly CommandAction[];
	/** A class for its panel. */
	className?: string;
	/** Open at first, uncontrolled. */
	defaultOpen?: boolean;
	/** The shortcut that opens and closes it (`'mod+k'`); `false` for none. */
	hotkey?: string | false;
	/** Replaces some of its texts (`commandPalette` of the language). */
	labels?: Partial<Texts>;
	/** Open, controlled. */
	open?: boolean;
	onOpenChange?: (open: boolean) => void;
}

export { type CommandAction } from './command-palette.model.ts';
