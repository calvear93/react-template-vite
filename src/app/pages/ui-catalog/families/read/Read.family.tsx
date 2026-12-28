import {
	AccordionExample,
	CardExample,
	GroupHeaderExample,
	HighlightExample,
	KbdExample,
	KpiRowExample,
	SplitterExample,
	SpoilerExample,
	TileCardExample,
	TimelineExample,
} from './content.examples.tsx';
import {
	AvatarExample,
	BadgeExample,
	BadgeListExample,
	ChipExample,
	IndicatorExample,
} from './marks.examples.tsx';
import { PatientBannerExample } from './patient.examples.tsx';

/**
 * Cards, marks and texts that say what there is.
 *
 * @returns examples of the family
 */
export const ReadFamily = () => (
	<>
		<BadgeExample />
		<BadgeListExample />
		<ChipExample />
		<AvatarExample />
		<IndicatorExample />
		<CardExample />
		<TileCardExample />
		<KpiRowExample />
		<TimelineExample />
		<GroupHeaderExample />
		<AccordionExample />
		<SpoilerExample />
		<SplitterExample />
		<KbdExample />
		<HighlightExample />
		<PatientBannerExample />
	</>
);
