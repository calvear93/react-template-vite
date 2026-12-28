import {
	type RefObject,
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
} from 'react';
import { endSlotColumn, usedColumns } from './end-slot.model.ts';

/**
 * Folds a FilterBar where it is narrow. Its fields are drawn once, into `host`
 * (an element of its own, through a portal), and it is the host that changes
 * place: in the bar (`home`) or, while the drawer is there, in it (`away`). So
 * the fields are never mounted twice nor unmounted: they keep what was typed and
 * stay fields of the form, in sight or not.
 *
 * The width is measured (a container query cannot move the fields into a modal):
 * the bar folds under `foldBelow` px of its own width, never when that is 0.
 *
 * @param options - the form, the width to fold under and the class of the host (read once)
 *
 * @returns the host, where it goes, and the state of the fold and of the drawer
 */
export const useFilterBarFold = ({
	foldBelow,
	form,
	hostClassName,
}: {
	foldBelow: number;
	form: RefObject<HTMLFormElement | null>;
	hostClassName: string;
}) => {
	const home = useRef<HTMLDivElement>(null);
	const [isNarrow, setIsNarrow] = useState(false);
	const [isOpen, setIsOpen] = useState(false);
	// made once: a new function would take the host out of the drawer and put it back with
	// every render, and the field being typed in would lose the focus
	const [fields] = useState(() => {
		const host = document.createElement('div');

		host.className = hostClassName;

		return {
			host,
			away: (node: HTMLElement | null) => {
				if (!node) return;

				node.append(host);

				// the drawer left the page (after its way out): back to the bar
				return () => {
					home.current?.append(host);
				};
			},
		};
	});
	const isFolded = isNarrow && foldBelow > 0;

	useLayoutEffect(() => {
		const { host } = fields;

		if (!host.isConnected) home.current?.append(host);

		return () => host.remove();
	}, [fields]);

	useEffect(() => {
		const node = form.current;

		if (!node || foldBelow <= 0 || typeof ResizeObserver !== 'function')
			return;

		const sizes = new ResizeObserver(() => {
			const { width } = node.getBoundingClientRect();
			// no width: not laid out (a hidden tab), nothing to decide yet
			const isUnder = width > 0 && width < foldBelow;

			setIsNarrow(isUnder);

			// wide again: the fields go back to the bar
			if (!isUnder) setIsOpen(false);
		});

		sizes.observe(node);

		return () => sizes.disconnect();
	}, [foldBelow, form]);

	return {
		away: fields.away,
		home,
		host: fields.host,
		isFolded,
		isOpen: isFolded && isOpen,
		setIsOpen,
	};
};

/** The columns of a bar with groups: three to a group, side by side where two of them fit. */
const groupColumns = (width: number) => {
	if (width >= 1040) return 6;

	return width >= 528 ? 3 : 1;
};

/**
 * The columns of a FilterBar that has groups (FilterGroup), by its own width:
 * `data-columns`, 1, 3 or 6, so the fields of every group line up. A bar without
 * groups, in a `row` or folded keeps its own layout.
 *
 * @param options - the form, the host of the fields, the layout and the fold
 */
export const useFilterBarColumns = ({
	form,
	host,
	isFolded,
	layout,
}: {
	form: RefObject<HTMLFormElement | null>;
	host: HTMLElement;
	isFolded: boolean;
	layout: 'grid' | 'row';
}) => {
	useLayoutEffect(() => {
		const node = form.current;

		if (!node || layout !== 'grid' || isFolded) return;

		const measure = () => {
			if (host.querySelector(':scope > [data-filter-group]'))
				node.setAttribute(
					'data-columns',
					String(groupColumns(node.getBoundingClientRect().width)),
				);
			else node.removeAttribute('data-columns');
		};
		const groups = new MutationObserver(measure);

		measure();
		groups.observe(host, { childList: true });

		const sizes =
			typeof ResizeObserver === 'function'
				? new ResizeObserver(measure)
				: undefined;

		sizes?.observe(node);

		return () => {
			groups.disconnect();
			sizes?.disconnect();
			node.removeAttribute('data-columns');
		};
	}, [form, host, isFolded, layout]);
};

/**
 * The room left at the right of the last field in sight of the last group (a hidden input
 * takes no place), where the group takes the row to its end: none in a box, whose room is
 * its own.
 */
const roomInGroup = (form: HTMLElement, group: Element | undefined) => {
	const kind = group?.getAttribute('data-filter-group');
	const isBox = kind === 'titled' && form.dataset.groups === 'box';

	if (!group || !kind || isBox) return 0;

	const field = [...group.children].findLast(
		(child) => child.getBoundingClientRect().width > 0,
	);

	if (!field) return 0;

	return (
		form.getBoundingClientRect().right - field.getBoundingClientRect().right
	);
};

/**
 * Places the end of a FilterBar (`end`, what it holds in `content`) in its grid:
 * the rest of the last row of fields when what it holds fits there, else a row
 * of its own (`endSlotColumn`); over the room a group leaves at the end of that row
 * (`data-over`), if it is there. Measured again when the bar or what it holds
 * changes size and when fields come or go in `host`; in a `row` layout, folded or
 * with no end (`present`) it is left to the CSS.
 *
 * @param options - the layout, the fold, whether there is an end, the form and the fields' host
 *
 * @returns the refs of the end and of its content
 */
export const useFilterBarEnd = ({
	form,
	host,
	isFolded,
	layout,
	present,
}: {
	form: RefObject<HTMLFormElement | null>;
	host: HTMLElement;
	isFolded: boolean;
	layout: 'grid' | 'row';
	present: boolean;
}) => {
	const active = present && layout === 'grid' && !isFolded;
	const end = useRef<HTMLDivElement>(null);
	const content = useRef<HTMLDivElement>(null);

	useLayoutEffect(() => {
		const node = form.current;
		const slot = end.current;
		const inner = content.current;

		if (!node || !slot || !inner) return;

		if (!active) {
			slot.style.gridColumn = '';
			delete slot.dataset.over;

			return;
		}

		const place = () => {
			// measured without its last place: a start past the explicit columns (left by a
			// wider bar) adds an implicit one, which the computed tracks would list and keep
			slot.style.gridColumn = '';
			delete slot.dataset.over;

			const style = getComputedStyle(node);
			const tracks = style.gridTemplateColumns
				.split(' ')
				.map((track) => Number.parseFloat(track))
				.filter((track) => track > 0);
			const gap = Number.parseFloat(style.columnGap) || 0;
			const column = tracks[0] ?? 0;
			// the last field in sight: a hidden input takes no cell
			const last = [...host.children].findLast(
				(child) => child.getBoundingClientRect().width > 0,
			);
			const start =
				node.getBoundingClientRect().left +
				(Number.parseFloat(style.paddingInlineStart) || 0);
			const used = last
				? usedColumns({
						column,
						columns: tracks.length,
						end: last.getBoundingClientRect().right - start,
						gap,
					})
				: 0;

			slot.style.gridColumn = endSlotColumn({
				column,
				columns: tracks.length,
				gap,
				needed: inner.offsetWidth,
				used,
			});

			if (
				used === tracks.length &&
				roomInGroup(node, last) >= inner.offsetWidth + 2 * gap
			)
				slot.dataset.over = 'group';
		};

		place();

		if (typeof ResizeObserver !== 'function') return;

		const sizes = new ResizeObserver(place);
		const fields = new MutationObserver(place);

		sizes.observe(node);
		sizes.observe(inner);
		fields.observe(host, { childList: true, subtree: true });

		return () => {
			sizes.disconnect();
			fields.disconnect();
		};
	}, [active, form, host]);

	return { content, end };
};
