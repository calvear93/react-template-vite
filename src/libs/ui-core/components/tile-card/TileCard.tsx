import {
	type ComponentProps,
	type ReactNode,
	type RefObject,
	use,
	useRef,
} from 'react';
import { Anchor } from '../../internal/anchor/Anchor.tsx';
import { cx } from '../../internal/cx.ts';
import { mergeRefs } from '../../internal/merge-refs.ts';
import { type Tone } from '../../internal/tone.ts';
import { Tooltip } from '../tooltip/Tooltip.tsx';
import { TileCardListContext } from './tile-card.context.ts';
import styles from './TileCard.module.css';

/** The data given: a falsy one is skipped. */
const dataOf = (data: TileCardProps['meta']) =>
	data?.filter((datum) => !!datum) ?? [];

const Title = ({
	card,
	copy,
	detail,
	href,
	onClick,
	title,
}: Pick<TileCardProps, 'copy' | 'detail' | 'href' | 'onClick' | 'title'> & {
	card: RefObject<HTMLDivElement | null>;
}) => {
	if (!href && !onClick) return <span className={styles.title}>{title}</span>;

	const data = dataOf(detail);
	const opener = href ? (
		<Anchor className={cx(styles.title, styles.opener)} href={href}>
			{title}
		</Anchor>
	) : (
		<button
			className={cx(styles.title, styles.opener)}
			onClick={onClick}
			type='button'
		>
			{title}
		</button>
	);

	if (data.length === 0) return opener;

	return (
		<Tooltip
			anchor={card}
			className={styles.hint}
			content={
				<span className={styles.detail}>
					<strong>{title}</strong>
					{data.map((datum, index) => (
						// the data of a card are a fixed set: the index is a stable key
						<span key={index}>
							{' '}
							{datum.label}: <b>{datum.value}</b>
						</span>
					))}
				</span>
			}
			copy={copy}
			side='bottom'
		>
			{opener}
		</Tooltip>
	);
};

const Tile = ({ tile }: { tile: TileCardTile }) => (
	<span className={styles.tile}>
		{tile.label && <span className={styles.caption}>{tile.label}</span>}
		<span className={cx(styles.value, tile.long && styles.long)}>
			{tile.value}
		</span>
	</span>
);

const Foot = ({ action, meta }: Pick<TileCardProps, 'action' | 'meta'>) => {
	const data = dataOf(meta);

	if (data.length === 0 && !action) return null;

	return (
		<div className={styles.foot}>
			{data.length > 0 && (
				<dl className={styles.meta}>
					{data.map((datum, index) => (
						// the data of a card are a fixed set: the index is a stable key
						<div className={styles.datum} key={index}>
							<dt>{datum.label}</dt>
							<dd>{datum.value}</dd>
						</div>
					))}
				</dl>
			)}
			{action && <div className={styles.action}>{action}</div>}
		</div>
	);
};

/**
 * One item of a list as a card: a tile at its side with what places it (a bed, a
 * room, an hour), its title, its state, a line and a few data, and one action in
 * its corner. With `href` or `onClick` the whole card leads there, through its
 * title; the action stays its own. `tone` colours the tile and `filled` the whole
 * card: the state itself is the `status`, with its word. Inside a TileCardGrid it
 * is an item of that list.
 *
 * What does not fit is cut: `detail` shows the title whole and the data given when the
 * pointer rests on the card or the focus is on it, beside the card and never over it, apart
 * from the hint of its action; with `copy` it offers that text to copy. A
 * card that leads nowhere has no focus, so it shows none; neither does a touch screen.
 *
 * @example
 * ```tsx
 * <TileCard
 *   tile={{ label: 'Room', value: '3' }}
 *   title='Anna Schmidt'
 *   status={<Badge tone='success' dot>In progress</Badge>}
 *   description='Trauma follow-up'
 *   meta={[{ label: 'Start', value: '09:15' }]}
 *   detail={[{ label: 'Start', value: 'Dec 23, 2026, 09:15' }]}
 *   tone='success'
 *   href='/rooms/3'
 * />
 * ```
 *
 * @returns card of an item
 */
export const TileCard = ({
	action,
	className,
	copy,
	description,
	detail,
	filled = false,
	href,
	meta,
	onClick,
	ref,
	status,
	tile,
	title,
	tone = 'neutral',
	...props
}: TileCardProps) => {
	const isListed = use(TileCardListContext);
	const card = useRef<HTMLDivElement>(null);

	return (
		<div
			className={cx(
				styles.root,
				styles[tone],
				filled && styles.filled,
				(href ?? onClick) && styles.actionable,
				className,
			)}
			ref={mergeRefs(card, ref)}
			role={isListed ? 'listitem' : undefined}
			{...props}
		>
			{tile && <Tile tile={tile} />}
			<div className={styles.body}>
				<div className={styles.head}>
					<Title
						card={card}
						copy={copy}
						detail={detail}
						href={href}
						onClick={onClick}
						title={title}
					/>
					{status}
				</div>
				{description && (
					<p className={styles.description}>{description}</p>
				)}
				<Foot action={action} meta={meta} />
			</div>
		</div>
	);
};

export interface TileCardDatum {
	label: ReactNode;
	value: ReactNode;
}

export interface TileCardTile {
	value: ReactNode;
	/** A short word over the value («Bed», «Room»). */
	label?: ReactNode;
	/** The value is longer than three characters (an hour): it is drawn smaller. */
	long?: boolean;
}

export interface TileCardProps extends Omit<
	ComponentProps<'div'>,
	'children' | 'onClick' | 'title'
> {
	title: ReactNode;
	/** One action of the card (a ghost icon button), in its corner. */
	action?: ReactNode;
	/** The text its `detail` offers to copy; without it, there is nothing to copy. */
	copy?: string;
	/** A line under the title. */
	description?: ReactNode;
	/** Its data in full, on hover or focus of a card that leads somewhere; a falsy one is skipped. */
	detail?: readonly (TileCardDatum | false | null | undefined)[];
	/** Colours the whole card with its tone, not only the tile. Default: `false`. */
	filled?: boolean;
	/** Where the whole card leads. */
	href?: string;
	/** A few data in a row, label then value; a falsy one is skipped. */
	meta?: readonly (TileCardDatum | false | null | undefined)[];
	/** The state of the item, with its word: a Badge. */
	status?: ReactNode;
	/** What places the item, at the side of the card. */
	tile?: TileCardTile;
	/** The colour of the tile. Default: `neutral`. */
	tone?: Tone;
	/** What the whole card does, when it is not a link. */
	onClick?: () => void;
}
