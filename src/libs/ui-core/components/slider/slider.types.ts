import { type ComponentProps } from 'react';
import { type UiTexts } from '../../i18n/en.ts';
import { type SliderMark, type SliderRangeValue } from './slider.model.ts';

interface SliderOwnProps extends Omit<
	ComponentProps<'input'>,
	'defaultValue' | 'max' | 'min' | 'size' | 'step' | 'type' | 'value'
> {
	/** Values named under the track. */
	marks?: readonly SliderMark[];
	/** The end of the scale (100 by default). */
	max?: number;
	/** The start of the scale (0 by default). */
	min?: number;
	/** Shows the value, written, at the end of the track. */
	showValue?: boolean;
	/** The size of the thumb and of the track. */
	size?: 'lg' | 'md' | 'sm';
	/** What a key moves it by (1 by default). */
	step?: number;
	/** Writes a value: said by assistive technology, shown by `showValue` and the marks without a label. */
	formatValue?: (value: number) => string;
}

/** The props of a Slider of one value. */
export interface SliderSingleProps extends SliderOwnProps {
	/** The value it starts with, and goes back to when its form is reset; `min` by default. */
	defaultValue?: number;
	/** Two thumbs: the value is a range, `[start, end]`. */
	range?: false;
	/** The value. Makes it controlled. */
	value?: number;
	/** The value chosen. */
	onValueChange?: (value: number) => void;
}

/** The props of a Slider of a range: two thumbs. */
export interface SliderRangeProps extends Omit<SliderOwnProps, 'name'> {
	/** Two thumbs: the value is a range, `[start, end]`. */
	range: true;
	/** The range it starts with, and goes back to when its form is reset; the whole scale by default. */
	defaultValue?: SliderRangeValue;
	/** The name the higher end is sent with. */
	endName?: string;
	/** Replaces some of its texts: the names of the two thumbs («From», «To»). */
	labels?: Partial<UiTexts['slider']>;
	/** The least distance between the two ends (0 by default: they may meet, never cross). */
	minDistance?: number;
	/** The name the lower end is sent with. */
	startName?: string;
	/** The range, `[start, end]`. Makes it controlled. */
	value?: SliderRangeValue;
	/** The range chosen. */
	onValueChange?: (value: SliderRangeValue) => void;
}

export type SliderProps = SliderRangeProps | SliderSingleProps;
