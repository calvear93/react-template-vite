import { type ComponentProps, type ReactNode, use } from 'react';
import { Anchor } from '../../internal/anchor/Anchor.tsx';
import { cx } from '../../internal/cx.ts';
import { type Tone } from '../../internal/tone.ts';
import { TileCardListContext } from './tile-card.context.ts';
import styles from './TileCard.module.css';

const Title = ({
	href,
	onClick,
	title,
}: Pick<TileCardProps, 'href' | 'onClick' | 'title'>) => {
	if (href)
		return (
			<Anchor className={cx(styles.title, styles.opener)} href={href}>
				{title}
			</Anchor>
		);

	if (onClick)
		return (
			<button
				className={cx(styles.title, styles.opener)}
				onClick={onClick}
				type='button'
			>
				{title}
			</button>
		);

	return <span className={styles.title}>{title}</span>;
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
	const data = meta?.filter((datum) => !!datum) ?? [];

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
 * @example
 * ```tsx
 * <TileCard
 *   tile={{ label: 'Room', value: '3' }}
 *   title='Anna Schmidt'
 *   status={<Badge tone='success' dot>In progress</Badge>}
 *   description='Trauma follow-up'
 *   meta={[{ label: 'Start', value: '09:15' }]}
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
	description,
	filled = false,
	href,
	meta,
	onClick,
	status,
	tile,
	title,
	tone = 'neutral',
	...props
}: TileCardProps) => {
	const isListed = use(TileCardListContext);

	return (
		<div
			className={cx(
				styles.root,
				styles[tone],
				filled && styles.filled,
				(href ?? onClick) && styles.actionable,
				className,
			)}
			role={isListed ? 'listitem' : undefined}
			{...props}
		>
			{tile && <Tile tile={tile} />}
			<div className={styles.body}>
				<div className={styles.head}>
					<Title href={href} onClick={onClick} title={title} />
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
	/** A line under the title. */
	description?: ReactNode;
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
