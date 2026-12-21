import { useRef, useSyncExternalStore } from 'react';
import {
	readSectionStatus,
	type SectionStatus,
} from './section-status.model.ts';

const NONE = '{}';

const elementsOf = (key: string) =>
	key
		.split('\n')
		.map((id) => document.getElementById(id))
		.filter((node) => node !== null);

/**
 * How each section of a form is, by the id of its element: `complete`, `incomplete`
 * (with how many data are `missing`), `optional` when it asks for nothing, and
 * `error` instead of `incomplete` once the person tried to send the form. It reads
 * the validity of the controls, so it draws nothing on them, and follows the form
 * as it is filled in, reset, or its fields come, go or are disabled.
 *
 * FormSections does it by itself with `showStatus`; this is for a page with its own
 * layout around a SectionNav.
 *
 * @example
 * ```tsx
 * const status = useSectionStatus(['worker', 'accident']);
 *
 * <SectionNav hints items={SECTIONS.map((item) => ({ ...item, ...status[item.id] }))} />
 * ```
 *
 * @param ids - the ids of the sections
 *
 * @returns the status of each section on the page
 */
export const useSectionStatus = (ids: readonly string[]) => {
	const isSent = useRef(false);
	const key = ids.join('\n');

	const subscribe = (notify: () => void) => {
		const [first] = elementsOf(key);

		if (!first) return () => undefined;

		const form = first.closest('form') ?? document.body;
		let timer: ReturnType<typeof setTimeout> | undefined;
		// a control says it is wrong once it is drawn with its new value: after the event
		const update = () => {
			clearTimeout(timer);
			timer = setTimeout(notify);
		};
		const send = () => {
			isSent.current = true;
			update();
		};
		const reset = () => {
			isSent.current = false;
			update();
		};
		const changes = new MutationObserver(update);

		changes.observe(form, {
			attributeFilter: ['aria-required', 'disabled', 'required'],
			attributes: true,
			childList: true,
			subtree: true,
		});
		form.addEventListener('input', update);
		form.addEventListener('change', update);
		form.addEventListener('submit', send);
		// what stops a submit; it does not bubble
		form.addEventListener('invalid', send, true);
		form.addEventListener('reset', reset);

		return () => {
			clearTimeout(timer);
			changes.disconnect();
			form.removeEventListener('input', update);
			form.removeEventListener('change', update);
			form.removeEventListener('submit', send);
			form.removeEventListener('invalid', send, true);
			form.removeEventListener('reset', reset);
		};
	};

	// as a text, which is the same while nothing changes
	const read = () =>
		JSON.stringify(
			Object.fromEntries(
				elementsOf(key).map((section) => [
					section.id,
					readSectionStatus(section, isSent.current),
				]),
			),
		);

	return JSON.parse(
		useSyncExternalStore(subscribe, read, () => NONE),
	) as Partial<Record<string, SectionStatus>>;
};
