import {
	ColorPicker,
	type HexColor,
	type IconName,
	IconPicker,
} from '#libs/ui-core';
import { useState } from 'react';
import { Example } from '../../components/example/Example.tsx';

const SWATCHES: readonly HexColor[] = [
	'#16803c',
	'#0070b8',
	'#5b4bb7',
	'#c0392b',
	'#d9822b',
	'#e3b505',
	'#4b5563',
	'#111827',
];

export const ColorPickerExample = () => {
	const [color, setColor] = useState<HexColor>('#0070b8');

	return (
		<Example
			layout='columns'
			note='Any color: an area of saturation and brightness, a bar of hues, its code and colors at hand. With the keyboard, the arrows move in the area (with Shift, further). It is for something a person tells apart by color; the colors of the app come from its tokens.'
			title='ColorPicker'
		>
			<ColorPicker
				aria-label='Color of the ward'
				onValueChange={setColor}
				swatches={SWATCHES}
				value={color}
			/>
			<p>Color chosen: {color}</p>
		</Example>
	);
};

export const IconPickerExample = () => {
	const [icon, setIcon] = useState<IconName | ''>('syringe');

	return (
		<Example
			layout='columns'
			note='An icon of the kit: searched by its name or what it is about, in English or in Spanish, or by category. The grid is one stop of Tab, and the arrows move by row and by column.'
			title='IconPicker'
		>
			<IconPicker
				aria-label='Icon of the unit'
				automatic='Automatic'
				onValueChange={setIcon}
				value={icon}
			/>
			<p>Icon chosen: {icon || 'automatic'}</p>
		</Example>
	);
};
