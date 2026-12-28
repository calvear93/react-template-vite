import {
	type ReactNode,
	useId,
	useLayoutEffect,
	useSyncExternalStore,
} from 'react';
import { createPortal } from 'react-dom';
import { type UiTexts } from '../../i18n/en.ts';
import { useTexts } from '../../i18n/texts.hook.ts';
import { type IconName } from '../../icon/icon.registry.ts';
import { Icon } from '../../icon/Icon.tsx';
import { defined } from '../../internal/defined.ts';
import { Button } from '../button/Button.tsx';
import { IconTile, type IconTileProps } from '../icon-tile/IconTile.tsx';
import { Kbd } from '../kbd/Kbd.tsx';
import { tourTextParts } from './tour.model.ts';
import {
	type TourEnding,
	type TourEngine,
	type TourNote,
	type TourSnapshot,
} from './tour.store.ts';
import styles from './Tour.module.css';

type Labels = UiTexts['tour'];

const NOTE_ICONS: Partial<Record<TourNote, IconName>> = {
	done: 'check',
	missing: 'info',
	nothing: 'info',
};

/** The text of a step: strong words and keys drawn, the rest as it is. */
const StepText = ({ text }: { text: string }) =>
	tourTextParts(text).map((part, index) => {
		// the pieces of a text never move: the place is a stable key
		if (part.kind === 'strong')
			return <strong key={index}>{part.text}</strong>;
		if (part.kind === 'keys') return <Kbd key={index} keys={part.keys} />;

		return part.text;
	});

/** What a step or the ending says: its icon, its title and its text. */
const Words = ({
	id,
	children,
	icon,
	text,
	tile = { size: 'md' },
	title,
}: {
	id: string;
	text: string;
	title: string;
	children?: ReactNode;
	icon?: string;
	tile?: Pick<IconTileProps, 'color' | 'size'>;
}) => (
	<div aria-live='polite' className={styles.body} data-tour-words>
		<div className={styles.head}>
			{icon && (
				<IconTile
					className={styles.icon}
					// a spec of the app checks the names its tutorials give
					icon={icon as IconName}
					{...tile}
				/>
			)}
			<h2 className={styles.title} id={`${id}-title`}>
				{title}
			</h2>
		</div>
		<p className={styles.text} id={`${id}-text`}>
			<StepText text={text} />
		</p>
		{children}
	</div>
);

/** The way of a step: how far it is, back, and on (or done for the person). */
const StepFoot = ({
	engine,
	snapshot: { action, index },
	texts,
}: {
	engine: TourEngine;
	snapshot: TourSnapshot;
	texts: Labels;
}) => {
	const isPressed = action === 'click' || action === 'navigate';
	const forward = index === engine.total - 1 ? texts.finish : texts.next;

	return (
		<>
			<div aria-hidden className={styles.bar}>
				{Array.from({ length: engine.total }, (_, place) => (
					<span data-done={place <= index || undefined} key={place} />
				))}
			</div>
			<div className={styles.foot}>
				<span className={styles.count}>
					{texts.count(index + 1, engine.total)}
				</span>
				{index > 0 && (
					<Button onClick={engine.back} size='sm' variant='ghost'>
						{texts.back}
					</Button>
				)}
				<Button
					data-tour-next
					onClick={isPressed ? engine.doIt : engine.next}
					size='sm'
					variant={isPressed ? 'outlined' : 'solid'}
				>
					{isPressed ? texts.doIt : forward}
				</Button>
			</div>
		</>
	);
};

/** What comes after the last step. */
const EndingFoot = ({
	actions,
	engine,
}: Pick<TourEnding, 'actions'> & { engine: TourEngine }) => (
	<div className={styles.foot}>
		{actions.map(({ label, onSelect, variant = 'solid' }, index) => (
			<Button
				data-tour-next={index === actions.length - 1 || undefined}
				key={label}
				onClick={async () => {
					await engine.stop();
					onSelect?.();
				}}
				size='sm'
				variant={variant}
			>
				{label}
			</Button>
		))}
	</div>
);

/**
 * What the card of a tour says, in the card its engine places: the step, what it
 * asks for and the way on, or the ending.
 *
 * @returns the content of the card
 */
export const TourCard = ({ ending, engine, labels }: TourCardProps) => {
	const id = useId();
	const texts = { ...useTexts().tour, ...defined(labels) };
	const snapshot = useSyncExternalStore(engine.subscribe, engine.getSnapshot);
	const { isEnding, note, step } = snapshot;
	const { card } = engine;

	// the card is placed with what it holds now, before it is painted
	useLayoutEffect(() => {
		card.setAttribute('aria-labelledby', `${id}-title`);
		card.setAttribute('aria-describedby', `${id}-text`);
		engine.drawn();
	}, [card, engine, id, snapshot]);

	return createPortal(
		<>
			{step && (
				<>
					<Words
						icon={step.icon}
						id={id}
						text={step.text}
						title={step.title}
					>
						{note && (
							<p
								className={styles.note}
								data-action={snapshot.action}
							>
								<Icon
									name={NOTE_ICONS[note] ?? 'arrow-right'}
									size='sm'
								/>
								<span>{texts[note]}</span>
							</p>
						)}
					</Words>
					<StepFoot
						engine={engine}
						snapshot={snapshot}
						texts={texts}
					/>
				</>
			)}
			{isEnding && ending && (
				<>
					<Words
						icon='check'
						id={id}
						text={ending.text}
						tile={{ color: 'green', size: 'lg' }}
						title={ending.title}
					/>
					<EndingFoot actions={ending.actions} engine={engine} />
				</>
			)}
			<button
				aria-label={texts.close}
				className={styles.close}
				onClick={() => void engine.stop()}
				type='button'
			>
				<Icon name='close' size='sm' />
			</button>
		</>,
		card,
	);
};

export interface TourCardProps {
	engine: TourEngine;
	ending?: TourEnding;
	/** Replaces some of its texts. */
	labels?: Partial<Labels>;
}
