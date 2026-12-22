import {
	ColorExamples,
	IconsExample,
	IconTileExample,
	MotionExample,
	PrintExample,
	RadiiExample,
	SpacingExample,
	TypographyExample,
} from './tokens.examples.tsx';

/**
 * The tokens every piece is drawn with, and the icons.
 *
 * @returns examples of the family
 */
export const FoundationsFamily = () => (
	<>
		<ColorExamples />
		<TypographyExample />
		<SpacingExample />
		<RadiiExample />
		<MotionExample />
		<IconsExample />
		<IconTileExample />
		<PrintExample />
	</>
);
