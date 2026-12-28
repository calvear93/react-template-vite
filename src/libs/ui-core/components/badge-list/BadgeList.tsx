import { type ComponentProps, type ReactNode } from 'react';
import { useLocale } from '../../format/locale.hook.ts';
import { byLocale } from '../../format/locale.ts';
import { cx } from '../../internal/cx.ts';
import { Badge, type BadgeProps } from '../badge/Badge.tsx';
import { Tooltip } from '../tooltip/Tooltip.tsx';
import styles from './BadgeList.module.css';

/** The texts of the rest in one sentence, as the language of the kit lists them. */
const listFormat = byLocale(
	(locale) => new Intl.ListFormat(locale, { type: 'conjunction' }),
);

/**
 * Texts as badges in a row that wraps: synonyms, places, the roles or the tags in a cell.
 * They are categories, so neutral and small by default. Past `max` the rest is one «+N»
 * badge that names them in its hint, on hover and on focus, so a long list keeps the row
 * short. The texts that are not there are left out; with none left, `empty`.
 *
 * @example
 * ```tsx
 * <BadgeList items={product.tags} />
 * <BadgeList items={places.map(({ name }) => name)} max={8} />
 * ```
 *
 * @returns row of badges
 */
export const BadgeList = ({
	className,
	empty = '—',
	items,
	max = Infinity,
	size = 'sm',
	tone = 'neutral',
	...props
}: BadgeListProps) => {
	const { locale } = useLocale();
	const texts = (items ?? []).filter((text): text is string => Boolean(text));

	if (texts.length === 0) return empty;

	const rest = texts.slice(max);

	return (
		<span className={cx(styles.root, className)} {...props}>
			{texts.slice(0, max).map((text, index) => (
				// two may read the same, and a badge keeps nothing: its place is its key
				<Badge key={index} size={size} tone={tone}>
					{text}
				</Badge>
			))}
			{rest.length > 0 && (
				<Tooltip content={listFormat(locale).format(rest)}>
					<Badge size={size} tabIndex={0} tone={tone}>
						{`+${rest.length}`}
					</Badge>
				</Tooltip>
			)}
		</span>
	);
};

export interface BadgeListProps extends Omit<
	ComponentProps<'span'>,
	'children'
> {
	/** The texts; an empty one is left out. */
	items: readonly (string | null | undefined)[] | null | undefined;
	/** What shows with no texts. */
	empty?: ReactNode;
	/** How many badges at most, before «+N». */
	max?: number;
	size?: BadgeProps['size'];
	tone?: BadgeProps['tone'];
}
