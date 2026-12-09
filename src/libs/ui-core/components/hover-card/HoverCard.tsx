import {
	type AriaAttributes,
	cloneElement,
	type ReactElement,
	type ReactNode,
	useId,
	useRef,
} from 'react';
import { cx } from '../../internal/cx.ts';
import { Popup } from '../../internal/popup/Popup.tsx';
import { useHoverCard } from './hover-card.hook.ts';
import styles from './HoverCard.module.css';

/**
 * A preview of what a link or a name stands for (a worker, a patient, a report):
 * a card that opens when the pointer rests on it for a moment, and at once when
 * the keyboard reaches it. It stays while the pointer or the focus is on the link
 * or on the card — which may hold links of its own, next in the order of Tab —
 * and goes once they leave, or with Escape. The link points to the card with
 * `aria-details` while it is open: assistive technology says there are details,
 * and the card follows the link in the page.
 *
 * A preview only: touch screens have no hover, so what the card shows must be
 * reachable another way (the page the link goes to). Around a button that goes
 * nowhere, `openOnTap` lets a tap of a touch screen or a pen open the card and put
 * it away (a press outside does too); a mouse press stays as it is. For a hint of a few words
 * use Tooltip; for a panel opened by a press, Popover.
 *
 * @example
 * ```tsx
 * <HoverCard content={<WorkerSummary worker={worker} />}>
 *   <a href={`/workers/${worker.id}`}>{worker.name}</a>
 * </HoverCard>
 * ```
 *
 * @returns the link with its card
 */
export const HoverCard = ({
	align = 'start',
	children,
	className,
	closeDelay = 300,
	content,
	disabled = false,
	openDelay = 500,
	openOnTap = false,
	side = 'bottom',
}: HoverCardProps) => {
	const id = useId();
	const root = useRef<HTMLSpanElement>(null);
	const { handlers, isOpen } = useHoverCard({
		closeDelay,
		disabled,
		openDelay,
		openOnTap,
		root,
	});

	return (
		// the wrapper only catches what bubbles from the link and the card: it is not a control
		<span
			className={cx(styles.root, className)}
			ref={root}
			role='presentation'
			{...handlers}
		>
			{cloneElement(children, {
				'aria-details': isOpen ? id : undefined,
			})}

			<Popup
				align={align}
				anchor={root}
				className={styles.card}
				id={id}
				open={isOpen}
				side={side}
			>
				{content}
			</Popup>
		</span>
	);
};

export interface HoverCardProps {
	/** The link or the name it previews: one focusable element. */
	children: ReactElement<Pick<AriaAttributes, 'aria-details'>>;
	/** What the card shows: a few data of what the link names. */
	content: ReactNode;
	/** The edge of the link the card lines up with. */
	align?: 'center' | 'end' | 'start';
	className?: string;
	/** How long the card stays once the pointer leaves, in ms. */
	closeDelay?: number;
	/** No card for now. */
	disabled?: boolean;
	/** How long the pointer rests on the link before the card opens, in ms. */
	openDelay?: number;
	/**
	 * A tap of a touch screen or a pen on its child opens the card, and another one
	 * (or a press outside) puts it away: for a button, not for a link that goes to a page.
	 */
	openOnTap?: boolean;
	/** The side the card prefers; it takes the opposite one when it does not fit. */
	side?: 'bottom' | 'left' | 'right' | 'top';
}
