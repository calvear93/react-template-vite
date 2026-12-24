import { type ComponentProps, useState } from 'react';
import { useLocale } from '../../format/locale.hook.ts';
import { useTexts } from '../../i18n/texts.hook.ts';
import { type IconName } from '../../icon/icon.registry.ts';
import { Icon } from '../../icon/Icon.tsx';
import { cx } from '../../internal/cx.ts';
import { Input } from '../input/Input.tsx';
import { Select } from '../select/Select.tsx';
import { ChoiceGrid } from './ChoiceGrid.tsx';
import {
	findIcons,
	ICON_CATEGORIES,
	type IconCategory,
} from './icon-picker.model.ts';
import styles from './IconPicker.module.css';

/**
 * An icon of the kit, chosen by eye: a search by what it is called or about
 * (accents aside), a category, and a grid of them. The grid is one stop of the Tab
 * key: the arrows move in it, Enter chooses. With `automatic`, the first one gives
 * the choice back to the app (`''`).
 *
 * @example
 * ```tsx
 * <IconPicker aria-label='Icon of the unit' value={icon} onValueChange={setIcon} />
 * ```
 *
 * @returns icon picker
 */
export const IconPicker = ({
	automatic,
	className,
	onValueChange,
	value,
	...props
}: IconPickerProps) => {
	const texts = useTexts().iconPicker;
	const isSpanish = useLocale().locale.startsWith('es');
	const [search, setSearch] = useState('');
	const [category, setCategory] = useState<IconCategory | ''>('');
	const found = findIcons(category || undefined, search, isSpanish);
	const offersAutomatic = automatic && !search && !category;

	return (
		<div role='group' {...props} className={cx(styles.root, className)}>
			<div className={styles.filters}>
				<Input
					aria-label={texts.search}
					onChange={(event) => setSearch(event.target.value)}
					placeholder={texts.search}
					size='sm'
					type='search'
					value={search}
				/>
				<Select
					aria-label={texts.category}
					onChange={(event) =>
						setCategory(event.target.value as IconCategory | '')
					}
					options={[
						{ label: texts.all, value: '' },
						...ICON_CATEGORIES.map((name) => ({
							label: texts.categories[name],
							value: name,
						})),
					]}
					size='sm'
					value={category}
				/>
			</div>
			{found.length > 0 ? (
				<ChoiceGrid<IconName | ''>
					choices={[
						...(offersAutomatic
							? [
									{
										id: '' as const,
										drawing: <Icon name='refresh' />,
										label: automatic,
									},
								]
							: []),
						...found.map(({ label, name }) => ({
							id: name,
							drawing: <Icon name={name} />,
							label,
						})),
					]}
					label={texts.icons}
					onChoose={onValueChange}
					value={value}
				/>
			) : (
				<p className={styles.empty} role='status'>
					{texts.empty}
				</p>
			)}
		</div>
	);
};

export interface IconPickerProps extends Omit<
	ComponentProps<'div'>,
	'children' | 'defaultValue' | 'onChange'
> {
	/** The icon chosen; `''` for the automatic one, or none. */
	value: IconName | '';
	/** The name of the automatic one, when the app has an icon of its own to go back to. */
	automatic?: string;
	onValueChange: (name: IconName | '') => void;
}
