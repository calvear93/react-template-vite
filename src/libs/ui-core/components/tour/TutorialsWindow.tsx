import { use, useEffect, useId, useState } from 'react';
import { type UiTexts } from '../../i18n/en.ts';
import { useTexts } from '../../i18n/texts.hook.ts';
import { type IconName } from '../../icon/icon.registry.ts';
import { defined } from '../../internal/defined.ts';
import { Alert } from '../alert/Alert.tsx';
import { Badge } from '../badge/Badge.tsx';
import { Button } from '../button/Button.tsx';
import { Dialog } from '../dialog/Dialog.tsx';
import { EmptyState } from '../empty-state/EmptyState.tsx';
import { IconTile } from '../icon-tile/IconTile.tsx';
import { Loading } from '../loading/Loading.tsx';
import { PermissionContext } from '../permission-gate/permission.context.ts';
import { resumeAt, type Tutorial, tutorialsFor } from './tour.model.ts';
import {
	keepTutorialProgress,
	readTutorialProgress,
	type TutorialProgress,
} from './tour.progress.ts';
import { startTour, type TourOptions } from './tour.start.ts';
import { type TutorialsDialogProps } from './TutorialsDialog.tsx';
import styles from './Tour.module.css';

type Labels = UiTexts['tutorials'];

const nobodyCan = () => false;

/** Follows a tutorial from a step; its end offers the first of the others not done yet. */
const follow = (
	tutorial: Tutorial,
	start: number,
	options: Pick<TourOptions, 'current' | 'go' | 'labels'> & {
		storageKey: string;
		texts: Labels;
		tutorials: readonly Tutorial[];
	},
) => {
	const { storageKey, texts, tutorials, ...tour } = options;
	const { id, steps, title } = tutorial;
	const progress = readTutorialProgress(storageKey);
	const next = tutorials.find(
		(other) => other.id !== id && !progress[other.id]?.done,
	);

	void startTour({
		...tour,
		start,
		steps,
		ending: {
			text: texts.ended(title),
			title: texts.endedTitle,
			actions: next
				? [
						{ label: texts.finish, variant: 'ghost' },
						{
							label: texts.following(next.title),
							onSelect: () => follow(next, 0, options),
						},
					]
				: [{ label: texts.finish }],
		},
		onStep: (step) => keepTutorialProgress(storageKey, id, { step }),
		onEnd: ({ completed }) => {
			if (completed)
				keepTutorialProgress(storageKey, id, { done: true, step: 0 });
		},
	});
};

/** A tutorial of the window: what it teaches, how long it is, and where it was left. */
const TutorialItem = ({
	onBegin,
	progress: { done = false, step = 0 } = {},
	texts,
	tutorial: { description, icon, steps, title },
}: {
	progress: TutorialProgress | undefined;
	texts: Labels;
	tutorial: Tutorial;
	onBegin: (start: number) => void;
}) => {
	const id = useId();
	const start = resumeAt(steps, step);
	const isHalfway = start > 0;
	const again = done ? texts.repeat : texts.start;

	return (
		<li aria-labelledby={id} className={styles.tutorial}>
			<IconTile
				className={styles.tutorialIcon}
				icon={(icon as IconName | undefined) ?? 'book-open'}
				size='md'
			/>
			<div className={styles.tutorialText}>
				<h3 className={styles.tutorialTitle} id={id}>
					{title}
				</h3>
				{description && (
					<p className={styles.tutorialDescription}>{description}</p>
				)}
				<div className={styles.tutorialState}>
					<span>{texts.steps(steps.length)}</span>
					{done && (
						<Badge size='sm' tone='success'>
							{texts.done}
						</Badge>
					)}
					{isHalfway && (
						<Badge size='sm' tone='info'>
							{texts.halfway}
						</Badge>
					)}
				</div>
			</div>
			<div className={styles.tutorialActions}>
				{isHalfway && (
					<Button
						aria-describedby={id}
						onClick={() => onBegin(0)}
						size='sm'
						variant='ghost'
					>
						{texts.restart}
					</Button>
				)}
				<Button
					aria-describedby={id}
					onClick={() => onBegin(start)}
					size='sm'
					variant={done && !isHalfway ? 'outlined' : 'solid'}
				>
					{isHalfway ? texts.resume : again}
				</Button>
			</div>
		</li>
	);
};

/**
 * The window of a TutorialsDialog, whole. TutorialsDialog loads it on demand and
 * mounts it when it first opens. The tutorials are asked for at each opening: one
 * that failed offline is tried again.
 *
 * @returns the window of the tutorials
 */
export const TutorialsWindow = ({
	className,
	current,
	go,
	labels,
	load,
	onOpenChange,
	open,
	storageKey = 'ui.tutorials',
	tourLabels,
}: TutorialsDialogProps) => {
	const can = use(PermissionContext) ?? nobodyCan;
	const texts = { ...useTexts().tutorials, ...defined(labels) };
	const [all, setAll] = useState<readonly Tutorial[]>();
	const [hasFailed, setHasFailed] = useState(false);

	useEffect(() => {
		if (!open) return;

		let isWaitedFor = true;

		const bring = async () => {
			try {
				const { tutorials } = await load();

				if (!isWaitedFor) return;

				setAll(tutorials);
				setHasFailed(false);
			} catch {
				if (isWaitedFor) setHasFailed(true);
			}
		};

		void bring();

		return () => {
			isWaitedFor = false;
		};
		// asked for at each opening, not again because the app drew another function
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [open]);

	const tutorials = tutorialsFor(all ?? [], can);
	const progress = readTutorialProgress(storageKey);

	const begin = (tutorial: Tutorial, start: number) => {
		onOpenChange(false);
		follow(tutorial, start, {
			current,
			go,
			labels: tourLabels,
			storageKey,
			texts,
			tutorials,
		});
	};

	return (
		<Dialog
			className={className}
			description={texts.description}
			onOpenChange={onOpenChange}
			open={open}
			title={texts.title}
		>
			{hasFailed && !all && <Alert title={texts.failed} tone='danger' />}
			{!hasFailed && !all && <Loading />}
			{all && tutorials.length === 0 && <EmptyState title={texts.none} />}
			{tutorials.length > 0 && (
				<ul className={styles.tutorials}>
					{tutorials.map((tutorial) => (
						<TutorialItem
							key={tutorial.id}
							onBegin={(start) => begin(tutorial, start)}
							progress={progress[tutorial.id]}
							texts={texts}
							tutorial={tutorial}
						/>
					))}
				</ul>
			)}
		</Dialog>
	);
};
