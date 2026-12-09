import {
	type RefObject,
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
} from 'react';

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
