import { type ChangeEvent, type CSSProperties, useRef } from 'react';
import { useLocale } from '../../format/locale.hook.ts';
import { formatNumber } from '../../format/number.ts';
import { useTexts } from '../../i18n/texts.hook.ts';
import { cx } from '../../internal/cx.ts';
import { defined } from '../../internal/defined.ts';
import { useFieldControl } from '../../internal/field/use-field-control.hook.ts';
import { useFieldGroup } from '../../internal/field/use-field-group.hook.ts';
import { mergeRefs } from '../../internal/merge-refs.ts';
import { useControllableState } from '../../internal/use-controllable-state.hook.ts';
import { useFormReset } from '../../internal/use-form-reset.hook.ts';
import {
	moveRangeEnd,
	orderedRange,
	shareOf,
	type SliderRangeValue,
} from './slider.model.ts';
import { type SliderRangeProps } from './slider.types.ts';
import { SliderMarks } from './SliderMarks.tsx';
import styles from './Slider.module.css';

/**
 * A Slider with two thumbs: two native range inputs over one drawn track, each with
 * the whole scale, so the keys and what assistive technology says are the browser's.
 * The value of the one that moves is held back so they never cross.
 *
 * @returns slider of a range
 */
export const SliderRange = ({
	'aria-label': ariaLabel,
	'aria-labelledby': labelledBy,
	className,
	defaultValue,
	endName,
	formatValue,
	labels,
	marks,
	max = 100,
	min = 0,
	minDistance = 0,
	onChange,
	onValueChange,
	ref,
	showValue = false,
	size = 'md',
	startName,
	step = 1,
	value,
	...props
}: Omit<SliderRangeProps, 'range'>) => {
	const startInput = useRef<HTMLInputElement>(null);
	const { locale } = useLocale();
	const write =
		formatValue ?? ((value: number) => formatNumber(value, locale));
	const texts = { ...useTexts().slider, ...defined(labels) };
	const first = orderedRange(defaultValue ?? [min, max]);
	const [current, setCurrent] = useControllableState<SliderRangeValue>({
		defaultValue: first,
		onChange: onValueChange,
		value: value && orderedRange(value),
	});
	const [start, end] = current;
	// the label of its Field points to the first thumb, and names the group
	const field = useFieldControl(props);
	const group = useFieldGroup({
		'aria-label': ariaLabel,
		'aria-labelledby': labelledBy,
	});
	// past the middle the first thumb goes over the second: at the end of the scale it is the one that can still move
	const isStartOnTop = shareOf(start, min, max) > 0.5;

	// a reset form puts both ends back to their first values
	useFormReset(startInput, () => setCurrent(first));

	const move =
		(which: 'end' | 'start') => (event: ChangeEvent<HTMLInputElement>) => {
			const next = moveRangeEnd(
				current,
				which,
				Number(event.target.value),
				{ max, min, minDistance },
			);

			if (next[0] !== start || next[1] !== end) setCurrent(next);

			onChange?.(event);
		};

	return (
		<div
			aria-label={ariaLabel}
			aria-labelledby={group.labelledBy}
			className={cx(styles.root, className)}
			data-size={size}
			role='group'
			style={
				{
					'--ui-slider-end': shareOf(end, min, max),
					'--ui-slider-start': shareOf(start, min, max),
				} as CSSProperties
			}
		>
			<div className={styles.scale}>
				<div className={styles.rail}>
					<input
						{...field}
						aria-label={texts.start}
						aria-valuetext={write(start)}
						className={cx(styles.input, styles.thumb)}
						data-top={isStartOnTop || undefined}
						max={max}
						min={min}
						name={startName}
						onChange={move('start')}
						ref={mergeRefs(startInput, ref)}
						step={step}
						type='range'
						value={start}
					/>
					<input
						{...field}
						aria-label={texts.end}
						aria-valuetext={write(end)}
						className={cx(styles.input, styles.thumb)}
						id={
							field.id === undefined
								? undefined
								: `${field.id}-end`
						}
						max={max}
						min={min}
						name={endName}
						onChange={move('end')}
						step={step}
						type='range'
						value={end}
					/>
				</div>
				{marks && marks.length > 0 && (
					<SliderMarks
						formatValue={write}
						marks={marks}
						max={max}
						min={min}
					/>
				)}
			</div>
			{showValue && (
				<span aria-hidden className={styles.value}>
					{texts.range(write(start), write(end))}
				</span>
			)}
		</div>
	);
};
