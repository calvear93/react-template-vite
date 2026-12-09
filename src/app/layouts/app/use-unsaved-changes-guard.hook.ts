import { useBlocker } from '#libs/router';
import { type UnsavedChangesOptions, useUnsavedChanges } from '#libs/ui-core';
import { useEffect, useEffectEvent } from 'react';

/**
 * Keeps a page with unsaved changes from being left by accident. While `isDirty`,
 * going to another page of the app (a link, the menu, the back button) waits for
 * the question of the UI kit («Discard the changes?»): the navigation goes on
 * when the person drops the changes and is cancelled when they keep editing.
 * Closing or reloading the tab is asked by the browser itself.
 *
 * A change of the query or the hash of the same page is never held: filters and
 * tabs that write the URL keep working. After a save, be clean before navigating
 * (`flushSync`, or navigate from the effect of the saved state): a navigation
 * started while `isDirty` is still true asks.
 *
 * @example
 * ```tsx
 * const { confirmLeave } = useUnsavedChangesGuard(isDirty);
 *
 * <Button variant='ghost' onClick={async () => (await confirmLeave()) && reset()}>
 *   Undo
 * </Button>
 * ```
 *
 * @param isDirty - something was changed and not saved
 * @param options - the texts of the question
 *
 * @throws {UiContextException} outside of UiProvider
 *
 * @returns `confirmLeave`, to ask from a handler of the page, and whether a navigation waits
 */
export const useUnsavedChangesGuard = (
	isDirty: boolean,
	options?: UnsavedChangesOptions,
) => {
	const { confirmLeave } = useUnsavedChanges(isDirty, options);
	const blocker = useBlocker(
		({ currentLocation, nextLocation }) =>
			isDirty && currentLocation.pathname !== nextLocation.pathname,
	);
	const isBlocked = blocker.state === 'blocked';

	// the answer goes to the blocker of the render it arrives in
	const settle = useEffectEvent((isLeaving: boolean) => {
		if (blocker.state !== 'blocked') return;

		if (isLeaving) blocker.proceed();
		else blocker.reset();
	});
	const ask = useEffectEvent(async () => settle(await confirmLeave()));

	useEffect(() => {
		if (isBlocked) void ask();
	}, [isBlocked]);

	return { confirmLeave, isBlocked };
};
