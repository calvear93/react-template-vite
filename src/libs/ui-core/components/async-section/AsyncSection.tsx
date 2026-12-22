import { type ComponentProps, type ReactNode, useState } from 'react';
import { type UiTexts } from '../../i18n/en.ts';
import { useTexts } from '../../i18n/texts.hook.ts';
import { cx } from '../../internal/cx.ts';
import { defined } from '../../internal/defined.ts';
import { ErrorAlert } from '../alert/Alert.tsx';
import { Button } from '../button/Button.tsx';
import { EmptyState } from '../empty-state/EmptyState.tsx';
import { Loading } from '../loading/Loading.tsx';
import { Skeleton } from '../skeleton/Skeleton.tsx';
import { Spinner } from '../spinner/Spinner.tsx';
import { VisuallyHidden } from '../visually-hidden/VisuallyHidden.tsx';
import { type AsyncState, asyncStatus } from './async-section.model.ts';
import styles from './AsyncSection.module.css';

/** The widths of the lines of the skeleton, in turn: a text, not a block. */
const LINE_WIDTHS = ['100%', '92%', '76%', '84%'];

/**
 * An area that depends on data: while it loads, a loader in its place; if it
 * failed, the error with «Retry»; if it came empty, an empty state; and only
 * then its content. The content is mounted once its data is there, so it never
 * draws with half of it (a table empty because it failed, a select without
 * options). The area is `aria-busy` while it loads and says its state in
 * `data-status`.
 *
 * Give it the flags of a hook (`isLoading`, `error`, `isEmpty`) or a `status`.
 * `loader` is the brand's loader (an area), a `spinner` (a small one) or a
 * `skeleton` with the shape of a text. A refresh over content already shown is
 * a LoadingOverlay, not this.
 *
 * @example
 * ```tsx
 * <AsyncSection error={error} isEmpty={rows.length === 0} isLoading={isLoading}
 *   onRetry={reload}
 *   empty={<EmptyState title='No leaves in the period' />}>
 *   <DataTable caption='Leaves' columns={columns} rows={rows} />
 * </AsyncSection>
 * ```
 *
 * @returns async section
 */
export const AsyncSection = ({
	children,
	className,
	empty,
	error,
	fallback,
	isEmpty,
	isLoading,
	labels,
	loader = 'brand',
	onRetry,
	skeletonLines = 3,
	status,
	...props
}: AsyncSectionProps) => {
	const texts = { ...useTexts().asyncSection, ...defined(labels) };
	const [isRetrying, setIsRetrying] = useState(false);
	const shown = asyncStatus({ error, isEmpty, isLoading, status });

	const retry = async () => {
		setIsRetrying(true);

		try {
			await onRetry?.();
		} catch {
			// the error of a retry comes back through `error`: it is shown there
		} finally {
			setIsRetrying(false);
		}
	};

	const loading =
		fallback ??
		{
			brand: <Loading label={texts.loading} />,
			skeleton: (
				<div className={styles.skeleton}>
					{Array.from({ length: skeletonLines }, (_, index) => (
						<Skeleton
							// the lines are only a shape: the index is their identity
							key={index}
							width={LINE_WIDTHS[index % LINE_WIDTHS.length]}
						/>
					))}
					<VisuallyHidden role='status'>
						{texts.loading}
					</VisuallyHidden>
				</div>
			),
			spinner: (
				<Spinner
					block
					label={texts.loading}
					showLabel
					size='md'
					variant='drops'
				/>
			),
		}[loader];

	const content: Record<typeof shown, ReactNode> = {
		empty: empty ?? <EmptyState compact title={texts.empty} />,
		loading,
		ready: children,
		error: (
			<ErrorAlert
				actions={
					onRetry && (
						<Button
							icon='refresh'
							loading={isRetrying}
							onClick={retry}
							size='sm'
							variant='outlined'
						>
							{texts.retry}
						</Button>
					)
				}
				error={error}
				title={texts.error}
			/>
		),
	};

	return (
		<div
			aria-busy={shown === 'loading' || undefined}
			className={cx(styles.root, className)}
			data-status={shown}
			{...props}
		>
			{content[shown]}
		</div>
	);
};

export interface AsyncSectionProps
	extends AsyncState, Omit<ComponentProps<'div'>, 'children'> {
	/** What it shows once its data is there. */
	children?: ReactNode;
	/** What it shows when the data came empty. Default: a compact EmptyState. */
	empty?: ReactNode;
	/** What it shows while it loads, instead of the `loader`. */
	fallback?: ReactNode;
	/** The texts it shows by itself. */
	labels?: Partial<UiTexts['asyncSection']>;
	/** The brand's loader, a spinner or the shape of a text. */
	loader?: 'brand' | 'skeleton' | 'spinner';
	/** The lines of the `skeleton` loader. */
	skeletonLines?: number;
}
