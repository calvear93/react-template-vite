import { type ComponentProps } from 'react';
import { cx } from '../../internal/cx.ts';
import { TileCardListContext } from './tile-card.context.ts';
import styles from './TileCard.module.css';

/**
 * A list of TileCards in as many columns as fit: three on a wide screen, one on
 * a phone. Name the list with `aria-label` («Patients of Theatre 1»).
 *
 * @example
 * ```tsx
 * <TileCardGrid aria-label='Rooms'>
 *   <TileCard tile={{ label: 'Room', value: '3' }} title='Anna Schmidt' />
 * </TileCardGrid>
 * ```
 *
 * @returns grid of cards
 */
export const TileCardGrid = ({ className, ...props }: TileCardGridProps) => (
	<TileCardListContext value>
		<div className={cx(styles.grid, className)} role='list' {...props} />
	</TileCardListContext>
);

export interface TileCardGridProps extends ComponentProps<'div'> {}
