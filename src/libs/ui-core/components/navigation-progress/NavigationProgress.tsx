import { type ComponentProps, useRef } from 'react';
import { useTexts } from '../../i18n/texts.hook.ts';
import { cx } from '../../internal/cx.ts';
import { mergeRefs } from '../../internal/merge-refs.ts';
import { usePresence } from '../../internal/use-presence.hook.ts';
import { useNavigationProgress } from './navigation-progress.hook.ts';
import styles from './NavigationProgress.module.css';

/**
 * A thin bar along the top of the window while the app moves to another page (a
 * route that loads its code or its data). A navigation that ends within a moment
 * shows nothing; a longer one creeps forward and, once it ends, completes and
 * fades. It knows no router: the app says when a navigation is under way.
 *
 * @example
 * ```tsx
 * const navigation = useNavigation();
 *
 * <NavigationProgress active={navigation.state !== 'idle'} />
 * ```
 *
 * @returns navigation progress
 */
export const NavigationProgress = ({
	active,
	className,
	label: given,
	ref,
	...props
}: NavigationProgressProps) => {
	const texts = useTexts().navigationProgress;
	const label = given ?? texts.label;
	const bar = useRef<HTMLDivElement>(null);
	const isRunning = useNavigationProgress(active);
	const { isLeaving, isPresent } = usePresence(isRunning, bar);

	if (!isPresent) return null;

	return (
		<div
			aria-label={label}
			aria-valuemax={100}
			aria-valuemin={0}
			// while it runs nobody knows how far it is: indeterminate; at its end, complete
			aria-valuenow={isRunning ? undefined : 100}
			className={cx(styles.root, className)}
			data-leaving={isLeaving || undefined}
			data-state={isRunning ? 'running' : 'done'}
			ref={mergeRefs(bar, ref)}
			role='progressbar'
			{...props}
		>
			<span className={styles.indicator} />
		</div>
	);
};

export interface NavigationProgressProps extends Omit<
	ComponentProps<'div'>,
	'children'
> {
	/** Whether a navigation is under way. */
	active: boolean;
	/** The name of the bar. */
	label?: string;
}
