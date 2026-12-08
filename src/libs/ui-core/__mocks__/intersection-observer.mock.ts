import { onTestFinished } from 'vitest';

/** What a test says of an element it makes intersect. */
export type FakeIntersection = Partial<
	Omit<IntersectionObserverEntry, 'target'>
>;

/**
 * Replaces `IntersectionObserver` with one the test fires (happy-dom lays nothing
 * out, so the real one never says what is in sight).
 *
 * @example
 * ```ts
 * const sight = mockIntersectionObserver();
 *
 * act(() => sight.intersect(section, { isIntersecting: true }));
 * sight.options[0]; // the options the first observer was made with
 * ```
 *
 * @returns the control of the mock
 */
export const mockIntersectionObserver = () => {
	const watching = new Set<FakeIntersectionObserver>();
	const options: (IntersectionObserverInit | undefined)[] = [];

	class FakeIntersectionObserver implements IntersectionObserver {
		disconnect() {
			this.targets.clear();
			watching.delete(this);
		}
		observe(target: Element) {
			this.targets.add(target);
			watching.add(this);
		}
		takeRecords() {
			return [];
		}
		unobserve(target: Element) {
			this.targets.delete(target);
		}
		constructor(
			readonly callback: IntersectionObserverCallback,
			init?: IntersectionObserverInit,
		) {
			options.push(init);
			this.root = init?.root ?? null;
			this.rootMargin = init?.rootMargin ?? '0px';
			this.thresholds = [init?.threshold ?? 0].flat();
		}

		readonly root: Document | Element | null;

		readonly rootMargin: string;

		readonly scrollMargin = '0px';

		readonly targets = new Set<Element>();

		readonly thresholds: readonly number[];
	}

	const original = Object.getOwnPropertyDescriptor(
		globalThis,
		'IntersectionObserver',
	);
	let restored = false;
	const restore = () => {
		if (restored) return;
		restored = true;
		if (original)
			Object.defineProperty(globalThis, 'IntersectionObserver', original);
		else Reflect.deleteProperty(globalThis, 'IntersectionObserver');
	};

	Object.defineProperty(globalThis, 'IntersectionObserver', {
		configurable: true,
		value: FakeIntersectionObserver,
		writable: true,
	});
	// a test that fails before its end must not leave it to the next one
	onTestFinished(restore);

	return {
		/** The options each observer was made with, in order. */
		options,
		restore,
		/** How many observers watch something now. */
		get count() {
			return watching.size;
		},
		/** Tells every observer that watches `target` how it intersects now. */
		intersect: (target: Element, entry: FakeIntersection) => {
			for (const observer of watching)
				if (observer.targets.has(target))
					observer.callback(
						[{ ...entry, target } as IntersectionObserverEntry],
						observer,
					);
		},
	};
};
