import { type ComponentProps } from 'react';
import { type UiTexts } from '../../i18n/en.ts';
import { useTexts } from '../../i18n/texts.hook.ts';
import { type IconName } from '../../icon/icon.registry.ts';
import { defined } from '../../internal/defined.ts';
import { Button, type ButtonProps } from '../button/Button.tsx';
import { VisuallyHidden } from '../visually-hidden/VisuallyHidden.tsx';
import { type CopyState, useCopyButton } from './copy-button.hook.ts';

const ICONS: Record<CopyState, IconName> = {
	copied: 'check',
	failed: 'alert-circle',
	idle: 'copy',
};

/**
 * Copies a text to the clipboard: an id, a code, a reference. Round with its
 * icon alone by default; its name says what it does, and once pressed the outcome
 * (`copied`, `failed`), which a live region also announces. After
 * `timeout` ms it goes back. `labels.copy` names what it copies («Copy id»).
 *
 * @example
 * ```tsx
 * <CopyButton value={id} labels={{ copy: 'Copy id' }} />
 * <CopyButton value={folio} iconOnly={false} variant='outlined' />
 * ```
 *
 * @returns copy button
 */
export const CopyButton = ({
	iconOnly = true,
	labels,
	onClick,
	onCopied,
	onError,
	size = 'sm',
	timeout = 2000,
	value,
	variant = 'ghost',
	...props
}: CopyButtonProps) => {
	const texts = { ...useTexts().copyButton, ...defined(labels) };
	const { copy, state } = useCopyButton({
		onCopied,
		onError,
		timeout,
		value,
	});
	const said = { copied: texts.copied, failed: texts.failed, idle: '' }[
		state
	];

	return (
		<>
			<Button
				{...props}
				data-state={state}
				icon={ICONS[state]}
				iconOnly={iconOnly}
				onClick={(event) => {
					onClick?.(event);
					if (!event.defaultPrevented) void copy();
				}}
				size={size}
				variant={variant}
			>
				{said || texts.copy}
			</Button>
			<VisuallyHidden aria-live='polite' role='status'>
				{said}
			</VisuallyHidden>
		</>
	);
};

export interface CopyButtonProps extends Omit<
	ComponentProps<'button'>,
	'children' | 'onError' | 'type' | 'value'
> {
	/** The text copied. */
	value: string;
	/** Its icon alone, round (the default); `false` shows its text too. */
	iconOnly?: boolean;
	/** Replaces some of the texts of the language (`copy`, `copied`, `failed`). */
	labels?: Partial<UiTexts['copyButton']>;
	size?: ButtonProps['size'];
	/** How long the outcome is shown before it can be read as `copy` again, in ms. */
	timeout?: number;
	variant?: ButtonProps['variant'];
	/** Hears the text once it is in the clipboard. */
	onCopied?: (value: string) => void;
	/** Hears why the clipboard refused it. */
	onError?: (error: unknown) => void;
}
