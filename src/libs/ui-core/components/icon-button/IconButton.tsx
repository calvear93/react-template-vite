import { Button, type ButtonProps } from '../button/Button.tsx';
import { Tooltip, type TooltipProps } from '../tooltip/Tooltip.tsx';

/**
 * The action of a row or of a toolbar drawn as its icon alone: a `Button iconOnly`,
 * ghost and small by default, whose text is its accessible name and the hint of the kit
 * that shows on hover and on focus, in place of the one of the browser. It is for the
 * actions of a table, where buttons with text crowd the column; keep the text when no
 * icon says the action plainly. The `ref` and every other prop go to the button.
 *
 * @example
 * ```tsx
 * <IconButton icon='edit' onClick={edit}>Edit</IconButton>
 * <IconButton icon='trash' variant='ghost-destructive' onClick={remove}>Delete</IconButton>
 * ```
 *
 * @returns icon button with its hint
 */
export const IconButton = ({
	children,
	side,
	size = 'sm',
	variant = 'ghost',
	...props
}: IconButtonProps) => (
	<Tooltip content={children} describes={false} side={side}>
		<Button
			iconOnly
			size={size}
			title={undefined}
			variant={variant}
			{...props}
		>
			{children}
		</Button>
	</Tooltip>
);

type OwnProps = 'block' | 'children' | 'icon' | 'iconEnd' | 'iconOnly';

// each kind of button (a button, a link) keeps its own props
type Without<P, K extends PropertyKey> = P extends unknown ? Omit<P, K> : never;

export type IconButtonProps = Without<ButtonProps, OwnProps> & {
	/** What it does: its accessible name and its hint. */
	children: string;
	icon: NonNullable<ButtonProps['icon']>;
	/** The side its hint prefers. */
	side?: TooltipProps['side'];
};
