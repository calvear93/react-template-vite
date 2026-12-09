import { type ComponentProps, useId, useRef } from 'react';
import { useLocale } from '../../format/locale.hook.ts';
import { byLocale } from '../../format/locale.ts';
import { formatNumber } from '../../format/number.ts';
import { type CountedText, type UiTexts } from '../../i18n/en.ts';
import { useTexts } from '../../i18n/texts.hook.ts';
import { cx } from '../../internal/cx.ts';
import { defined } from '../../internal/defined.ts';
import { useFieldControl } from '../../internal/field/use-field-control.hook.ts';
import { HiddenInput } from '../../internal/hidden-input/HiddenInput.tsx';
import { mergeRefs } from '../../internal/merge-refs.ts';
import { plural } from '../../internal/plural.ts';
import { useValidity } from '../../internal/use-validity.hook.ts';
import { Chip } from '../chip/Chip.tsx';
import { VisuallyHidden } from '../visually-hidden/VisuallyHidden.tsx';
import { useTagsInput } from './tags-input.hook.ts';
import control from '../../internal/control/control.module.css';
import styles from './TagsInput.module.css';

const NONE: readonly string[] = [];

const listFormats = byLocale(
	(locale) => new Intl.ListFormat(locale, { type: 'conjunction' }),
);

/** The texts of a TagsInput: the name of its list and of its buttons, what its live region says. */
export type TagsInputLabels = UiTexts['tagsInput'];

/** What a TagsInput says when it refuses a tag, or has none and needs one. */
export type TagsInputMessages = UiTexts['tagsMessages'];

/**
 * Free texts as tags: keywords, codes, emails, typed one after the other. Enter or
 * a comma adds what was typed (trimmed), and so does leaving the box; a text
 * pasted with commas, semicolons or lines adds each part at once. A tag the list
 * already has (accents and case aside), one `validate` rejects and one past
 * `maxTags` are refused, and the box says why under it. Backspace in an empty
 * box removes the last tag; each tag has its own remove button.
 *
 * For options known beforehand, `MultiSelect`. Inside a Field it takes its label,
 * hint, error and `required` (at least one tag); with a `name` its form gets one
 * value per tag (`formData.getAll(name)`), and a reset gives back its first tags.
 *
 * @example
 * ```tsx
 * <Field label='Keywords' hint='Split with a comma or Enter'>
 *   <TagsInput name='keywords' maxTags={10} />
 * </Field>
 * ```
 *
 * @returns tags input
 */
export const TagsInput = ({
	className,
	defaultValue = NONE,
	disabled,
	form,
	labels,
	maxTags,
	messages,
	name,
	onBlur,
	onKeyDown,
	onPaste,
	onValueChange,
	ref,
	size = 'md',
	validate,
	value,
	...props
}: TagsInputProps) => {
	const messageId = useId();
	const input = useRef<HTMLInputElement>(null);
	const area = useRef<HTMLDivElement>(null);
	const { locale } = useLocale();
	const kit = useTexts();
	const texts = { ...kit.tagsInput, ...defined(labels) };
	const refusals = { ...kit.tagsMessages, ...defined(messages) };
	// a counted text with its count, and what fills its other blank
	const counted = (text: CountedText, count: number) =>
		plural(count, text[0], text[1], locale).replace(
			'{count}',
			formatNumber(count, locale),
		);
	const warnings = {
		...refusals,
		max: (max: number) => counted(refusals.max, max),
	};
	const box = useTagsInput({
		area,
		defaultValue,
		disabled,
		input,
		maxTags,
		onValueChange,
		refusals: warnings,
		validate,
		value,
		announce: {
			removed: texts.removed,
			added: (tags: readonly string[]) =>
				counted(texts.added, tags.length).replace(
					'{list}',
					listFormats(locale).format(tags),
				),
		},
	});
	const { required, ...field } = useFieldControl({
		...props,
		'aria-invalid': box.message ? true : props['aria-invalid'],
		'aria-describedby': cx(
			props['aria-describedby'],
			box.message && messageId,
		),
	});
	const isInvalid =
		field['aria-invalid'] === true || field['aria-invalid'] === 'true';

	// at least one tag when required (the box itself may stay empty); a refused text stops
	// its form with why
	useValidity(
		input,
		box.message ??
			(required && box.tags.length === 0 ? warnings.required : undefined),
	);

	return (
		<div className={cx(styles.root, className)}>
			<div
				className={cx(control.control, control[size], styles.box)}
				data-disabled={disabled || undefined}
				data-invalid={isInvalid || undefined}
				ref={area}
			>
				{box.tags.length > 0 && (
					<ul aria-label={texts.list} className={styles.tags}>
						{box.tags.map((tag) => (
							<li className={styles.tag} key={tag}>
								<Chip
									labels={{ remove: () => texts.remove(tag) }}
									onRemove={
										box.remove &&
										(() => {
											box.remove?.(tag);
											input.current?.focus();
										})
									}
									size='sm'
								>
									{tag}
								</Chip>
							</li>
						))}
					</ul>
				)}
				<input
					autoComplete='off'
					type='text'
					{...field}
					aria-required={required || undefined}
					className={styles.input}
					disabled={disabled}
					form={form}
					onBlur={(event) => {
						onBlur?.(event);
						box.commit();
					}}
					onChange={(event) =>
						box.handleTextChange(event.target.value)
					}
					onKeyDown={(event) => {
						onKeyDown?.(event);
						if (!event.defaultPrevented) box.handleKeyDown(event);
					}}
					onPaste={(event) => {
						onPaste?.(event);
						if (!event.defaultPrevented) box.handlePaste(event);
					}}
					ref={mergeRefs(input, ref)}
					value={box.text}
				/>
			</div>
			{name && (
				<HiddenInput
					disabled={disabled}
					form={form}
					name={name}
					value={box.tags}
				/>
			)}
			<span aria-live='polite' className={control.error} id={messageId}>
				{box.message}
			</span>
			<VisuallyHidden role='status'>{box.announcement}</VisuallyHidden>
		</div>
	);
};

export interface TagsInputProps extends Omit<
	ComponentProps<'input'>,
	'defaultValue' | 'name' | 'onChange' | 'size' | 'type' | 'value'
> {
	/** The tags it starts with, and goes back to when its form is reset. */
	defaultValue?: readonly string[];
	/** Replaces some of its texts (`list`, `remove`, `removed`, `added`). */
	labels?: Partial<TagsInputLabels>;
	/** The most tags it takes. */
	maxTags?: number;
	/** Replaces some of what it says when it refuses (`required`, `duplicate`, `max`). */
	messages?: Partial<TagsInputMessages>;
	/** The name the tags are sent with, one value each. */
	name?: string;
	size?: 'lg' | 'md' | 'sm';
	/** The tags, controlled. */
	value?: readonly string[];
	/** Hears the tags each time one goes in or out. */
	onValueChange?: (tags: readonly string[]) => void;
	/** Why a tag cannot go in; nothing when it can. */
	validate?: (tag: string) => string | undefined;
}
