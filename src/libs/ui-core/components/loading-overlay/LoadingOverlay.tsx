import { type ComponentProps, useRef } from 'react';
import { cx } from '../../internal/cx.ts';
import { usePresence } from '../../internal/use-presence.hook.ts';
import { Spinner } from '../spinner/Spinner.tsx';
import styles from './LoadingOverlay.module.css';

/**
 * An area that reloads without losing what it shows: while `visible`, a veil with a
 * spinner covers its content, which stays in place but out of reach (`inert`), and the
 * area says it is busy. For a card or a table that refreshes; a first load with nothing
 * to show yet is a `Spinner` or a `Skeleton`.
 *
 * @example
 * ```tsx
 * <LoadingOverlay visible={isRefreshing} label='Refreshing reports'>
 *   <DataTable … />
 * </LoadingOverlay>
 * ```
 *
 * @returns loading overlay
 */
export const LoadingOverlay = ({
	children,
	className,
	label,
	visible,
	...props
}: LoadingOverlayProps) => {
	const veil = useRef<HTMLDivElement>(null);
	const { isLeaving, isPresent } = usePresence(visible, veil);

	return (
		<div
			aria-busy={visible || undefined}
			className={cx(styles.root, className)}
			{...props}
		>
			<div className={styles.content} inert={visible || undefined}>
				{children}
			</div>

			{isPresent && (
				<div
					aria-hidden={isLeaving || undefined}
					className={styles.veil}
					data-leaving={isLeaving || undefined}
					ref={veil}
				>
					<Spinner label={label} size='md' variant='drops' />
				</div>
			)}
		</div>
	);
};

export interface LoadingOverlayProps extends ComponentProps<'div'> {
	/** Whether the content is reloading. */
	visible: boolean;
	/** What is loading, in words: announced, never shown. Default: the Spinner's («Loading»). */
	label?: string;
}
