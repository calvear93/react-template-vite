import {
	type ComponentProps,
	type MouseEvent,
	type ReactNode,
	useState,
} from 'react';
import { type UiTexts } from '../../i18n/en.ts';
import { useTexts } from '../../i18n/texts.hook.ts';
import { type IconName } from '../../icon/icon.registry.ts';
import { defined } from '../../internal/defined.ts';
import { Button, type ButtonProps } from '../button/Button.tsx';
import { VisuallyHidden } from '../visually-hidden/VisuallyHidden.tsx';
import { useCountdown } from './countdown-button.hook.ts';
import { formatCountdown } from './countdown.model.ts';
import styles from './CountdownButton.module.css';

/**
 * An action that has to wait before it can be taken again: «Resend code» after
 * a code was sent, «Call again» after a call. While it waits its text counts
 * down («Resend in 0:42») and it does nothing; at the end its text is the
 * action's. Pressing it runs `onClick` and starts the wait again; an `onClick` that
 * returns a promise keeps it busy until it settles, and the wait starts again only
 * when it resolves (a failure leaves it ready: the app says what went wrong).
 *
 * It never leaves the keyboard: while it waits it is `aria-disabled`, not
 * `disabled`, so the focus stays on it. The countdown is not read every second:
 * a hidden polite status says when the wait starts and when it ends.
 *
 * Remount it with a new `key` to start the wait over from the outside.
 *
 * @example
 * ```tsx
 * <CountdownButton seconds={60} variant='outlined'
 *   labels={{ waiting: (time) => `Resend in ${time}` }}
 *   onClick={() => api.resendCode(phone)}>
 *   Resend code
 * </CountdownButton>
 * ```
 *
 * @returns countdown button
 */
export const CountdownButton = ({
	autoStart = true,
	children,
	className,
	labels,
	onClick,
	onComplete,
	seconds = 60,
	...props
}: CountdownButtonProps) => {
	const texts = { ...useTexts().countdownButton, ...defined(labels) };
	const [isPending, setIsPending] = useState(false);
	const { isWaiting, remaining, start } = useCountdown({
		autoStart,
		onComplete,
		seconds,
	});
	const announcement = isWaiting
		? texts.waiting(formatCountdown(seconds))
		: typeof children === 'string'
			? children
			: texts.ready;

	const handleClick = async (event: MouseEvent<HTMLButtonElement>) => {
		if (isWaiting || isPending) return;

		const result = onClick?.(event);

		if (!(result instanceof Promise)) {
			start();

			return;
		}

		setIsPending(true);

		try {
			await result;
			start();
		} catch {
			// a failure leaves it ready to try again: the app tells what went wrong
		} finally {
			setIsPending(false);
		}
	};

	return (
		<>
			<Button
				aria-disabled={isWaiting || undefined}
				className={className}
				data-waiting={isWaiting || undefined}
				loading={isPending}
				onClick={handleClick}
				{...props}
			>
				{isWaiting ? (
					<span className={styles.waiting}>
						{texts.waiting(formatCountdown(remaining))}
					</span>
				) : (
					children
				)}
			</Button>
			<VisuallyHidden role='status'>{announcement}</VisuallyHidden>
		</>
	);
};

export interface CountdownButtonProps extends Omit<
	ComponentProps<'button'>,
	'children' | 'onClick'
> {
	/** The text of the action, shown once the wait ended («Resend code»). */
	children: ReactNode;
	/** Starts waiting when it mounts. Off, it starts ready and waits after each press. */
	autoStart?: boolean;
	/** Takes the width of its container. */
	block?: boolean;
	/** An icon before the text. */
	icon?: IconName;
	/** The texts of the wait. */
	labels?: Partial<UiTexts['countdownButton']>;
	/** How long the wait is, in seconds. */
	seconds?: number;
	size?: ButtonProps['size'];
	variant?: ButtonProps['variant'];
	/** Runs the action; a promise keeps it busy, and the wait starts again when it resolves. */
	onClick?: (event: MouseEvent<HTMLButtonElement>) => unknown;
	/** The wait ended: the action can be taken. */
	onComplete?: () => void;
}
