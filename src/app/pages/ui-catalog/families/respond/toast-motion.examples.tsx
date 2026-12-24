import {
	Button,
	configureToasts,
	Field,
	Select,
	Slider,
	toast,
	TOAST_MOTION,
	TOAST_OFFSET,
	type ToastMotion,
	type ToastSettings,
} from '#libs/ui-core';
import { useEffect, useState } from 'react';
import { Example } from '../../components/example/Example.tsx';

const ANIMATIONS = [
	{ label: 'slide: from its side', value: 'slide' },
	{ label: 'pop: grows', value: 'pop' },
	{ label: 'fade: fades in', value: 'fade' },
	{ label: 'none: no animation', value: 'none' },
];

const CORNERS = [
	{ label: 'Top right', value: 'top-right' },
	{ label: 'Top left', value: 'top-left' },
	{ label: 'Bottom right', value: 'bottom-right' },
	{ label: 'Bottom left', value: 'bottom-left' },
];

const NOTICES = {
	danger: 'It could not be sent',
	info: 'There is a new version',
	success: 'Changes saved',
	warning: '2 rows have no code',
};

const NOTICE_TONES = [
	{ label: 'Success', value: 'success' },
	{ label: 'Information', value: 'info' },
	{ label: 'Warning', value: 'warning' },
	{ label: 'Error (it stays until closed)', value: 'danger' },
];

/**
 * Every value of a toast, to try it. The corner and the offset are those of the page: they move
 * the toasts on screen, and go back to the default with the example.
 *
 * @returns example of the motion of a toast
 */
export const ToastMotionExample = () => {
	const [count, setCount] = useState(1);
	const [isFromOutside, setIsFromOutside] = useState(true);
	const [motion, setMotion] = useState(TOAST_MOTION);
	const [offset, setOffset] = useState({ x: TOAST_OFFSET, y: TOAST_OFFSET });
	const [position, setPosition] =
		useState<ToastSettings['position']>('top-right');
	const [tone, setTone] = useState<keyof typeof NOTICES>('success');
	const [travel, setTravel] = useState(80);
	const isSlide = motion.animation === 'slide';

	useEffect(() => {
		configureToasts({ offset, position });
	}, [offset, position]);

	useEffect(() => () => configureToasts(), []);

	return (
		<Example
			layout='columns'
			note='The app chooses the motion once, with configureToasts({ motion, offset, position }), and a toast may have its own. offset is what the toasts keep from the edges of the screen. bounce goes from 0 (none) to 1. A toast is taken away with its button, with Escape while it has the focus, or dragged to its side; two or three clicks select its text. With reduced motion in the settings, nothing moves.'
			title='toast: motion and drag'
		>
			<Field label='Animation'>
				<Select
					onChange={({ target }) =>
						setMotion({
							...motion,
							animation: target.value as ToastMotion['animation'],
						})
					}
					options={ANIMATIONS}
					value={motion.animation}
				/>
			</Field>
			<Field label='Corner'>
				<Select
					onChange={({ target }) =>
						setPosition(target.value as ToastSettings['position'])
					}
					options={CORNERS}
					value={position}
				/>
			</Field>
			<Field label='Tone'>
				<Select
					onChange={({ target }) =>
						setTone(target.value as keyof typeof NOTICES)
					}
					options={NOTICE_TONES}
					value={tone}
				/>
			</Field>
			<Field label='Bounce (bounce)'>
				<Slider
					max={1}
					onValueChange={(bounce) => setMotion({ ...motion, bounce })}
					showValue
					step={0.05}
					value={motion.bounce}
				/>
			</Field>
			<Field label='Way in, in ms (duration)'>
				<Slider
					max={1200}
					min={100}
					onValueChange={(duration) =>
						setMotion({ ...motion, duration })
					}
					showValue
					step={50}
					value={motion.duration}
				/>
			</Field>
			<Field label='Where it comes from (travel)'>
				<Select
					disabled={!isSlide}
					onChange={({ target }) =>
						setIsFromOutside(target.value === 'full')
					}
					options={[
						{ label: 'Out of the screen (full)', value: 'full' },
						{ label: 'The pixels chosen', value: 'px' },
					]}
					value={isFromOutside ? 'full' : 'px'}
				/>
			</Field>
			<Field label='Travel, in px'>
				<Slider
					disabled={!isSlide || isFromOutside}
					max={400}
					min={20}
					onValueChange={setTravel}
					showValue
					step={10}
					value={travel}
				/>
			</Field>
			<Field label='From the side (offset.x)'>
				<Slider
					max={200}
					onValueChange={(x) => setOffset({ ...offset, x })}
					showValue
					step={4}
					value={offset.x}
				/>
			</Field>
			<Field label='From the top or bottom (offset.y)'>
				<Slider
					max={200}
					onValueChange={(y) => setOffset({ ...offset, y })}
					showValue
					step={4}
					value={offset.y}
				/>
			</Field>
			<Button
				onClick={() => {
					setCount(count + 1);
					toast(`${NOTICES[tone]} (${count})`, {
						description: 'Drag it to its side to dismiss it',
						tone,
						motion: {
							...motion,
							travel: isFromOutside ? 'full' : travel,
						},
					});
				}}
			>
				Show the toast
			</Button>
		</Example>
	);
};
