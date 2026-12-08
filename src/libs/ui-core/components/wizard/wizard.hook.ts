import { useEffect, useRef, useState } from 'react';
import { useControllableState } from '../../internal/use-controllable-state.hook.ts';

/** What a step of a Wizard needs from the flow: its check before going on. */
interface FlowStep {
	/** Checks the step before going on: `false` stays, a throw shows its error. */
	onNext?: (data: FormData) => unknown;
}

/**
 * The flow of a Wizard: the step in progress (controlled or not), going on and
 * back, jumping to a step, and the heading that takes the focus at each change of
 * step.
 *
 * Going on reads the form whole (every step is in it) and asks the step's
 * `onNext`: `false` (or a promise of it) stays, anything else goes on; on the
 * last step, `onSubmit` runs after it. While either runs the flow is pending, and
 * what they throw is kept as its error until the next try or a step back.
 *
 * A jump goes back to any step, and forward only up to the furthest step reached;
 * forward, it asks the `onNext` of every step on the way, in order, as «Next»
 * would, and stops at the first that says no or throws.
 *
 * @param options - the steps, the step controlled or its start, and the submit
 *
 * @returns the step, the pending state and error, the heading and the moves
 */
export const useWizard = ({
	defaultStep,
	onStepChange,
	onSubmit,
	step,
	steps,
}: {
	defaultStep: number;
	steps: readonly FlowStep[];
	step?: number;
	onSubmit: (data: FormData) => unknown;
	onStepChange?: (step: number) => void;
}) => {
	const [current, setCurrent] = useControllableState({
		defaultValue: defaultStep,
		onChange: onStepChange,
		value: step,
	});
	const [isPending, setIsPending] = useState(false);
	const [error, setError] = useState<unknown>();
	const [reached, setReached] = useState(current);
	const heading = useRef<HTMLHeadingElement>(null);
	const shown = useRef(current);
	const isLast = current === steps.length - 1;

	// the furthest step reached, however it was (going on, a parent that sets it)
	if (current > reached) setReached(current);

	// a new step takes the focus to its heading: the person hears where they are,
	// and Tab goes on from the top of its fields (not on the first draw)
	useEffect(() => {
		if (shown.current === current) return;

		shown.current = current;
		heading.current?.focus();
	}, [current]);

	const next = async (form: HTMLFormElement) => {
		if (isPending) return;

		const data = new FormData(form);

		setError(undefined);
		setIsPending(true);

		try {
			const verdict = await steps[current]?.onNext?.(data);

			if (verdict === false) return;

			if (isLast) await onSubmit(data);
			else setCurrent(current + 1);
		} catch (error_) {
			setError(error_);
		} finally {
			setIsPending(false);
		}
	};

	const back = () => {
		if (isPending || current === 0) return;

		setError(undefined);
		setCurrent(current - 1);
	};

	/**
	 * Goes to a step: back at once, forward through the checks of the steps on the
	 * way (to the furthest reached at most).
	 *
	 * @param target - the step to go to
	 * @param form - the form of the Wizard, whose data the checks get
	 */
	const goTo = async (target: number, form: HTMLFormElement) => {
		if (isPending || target === current || target > reached) return;

		setError(undefined);

		if (target < current) {
			setCurrent(target);

			return;
		}

		const data = new FormData(form);
		let at = current;

		setIsPending(true);

		try {
			while (at < target) {
				// the steps run in order: each check waits for the one before

				const verdict = await steps[at]?.onNext?.(data);

				if (verdict === false) break;

				at += 1;
			}
		} catch (error_) {
			setError(error_);
		} finally {
			setIsPending(false);
			setCurrent(at);
		}
	};

	return {
		back,
		current,
		error,
		goTo,
		heading,
		isLast,
		isPending,
		next,
		reached,
	};
};
