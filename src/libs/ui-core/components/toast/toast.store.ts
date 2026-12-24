import { type ReactNode } from 'react';
import { type Tone } from '../../internal/tone.ts';
import { type ToastMotion, type ToastOffset } from './toast.motion.ts';

/** A toast on screen. */
export interface ToastItem {
	id: number;
	/** Milliseconds on screen; 0 keeps it until it is closed. */
	duration: number;
	message: ReactNode;
	tone: Exclude<Tone, 'neutral'>;
	description?: ReactNode;
	/** Whether it can be dragged away. */
	draggable?: boolean;
	/** How this one moves, over what the Toaster says. */
	motion?: Partial<ToastMotion>;
	/** How many times it was asked while on screen: each one starts its time again. */
	times?: number;
}

export interface ToastOptions {
	/** A second line under the message. */
	description?: ReactNode;
	/** Whether it can be dragged to its side to take it away (default true). */
	draggable?: boolean;
	/** Milliseconds on screen (default 4500); 0 keeps it until it is closed. */
	duration?: number;
	/** How this one moves, over what the Toaster says for all: `{ animation: 'pop' }`. */
	motion?: Partial<ToastMotion>;
	tone?: ToastItem['tone'];
}

/** Where the toasts go and how they move. */
export interface ToastSettings {
	/** How they move, over the defaults of the kit: a toast may say its own. */
	motion?: Partial<ToastMotion>;
	/** What they keep from the edges of the screen, in px: 16 by default, up to 200. */
	offset?: Partial<ToastOffset> | number;
	/** Their corner: `top-right` by default. */
	position?: 'bottom-left' | 'bottom-right' | 'top-left' | 'top-right';
}

const settingsListeners = new Set<() => void>();
let settings: ToastSettings = {};

const listeners = new Set<() => void>();
let items: readonly ToastItem[] = [];
let lastId = 0;

const emit = (next: readonly ToastItem[]) => {
	items = next;

	for (const listener of listeners) listener();
};

/**
 * A short confirmation in the corner that goes by itself: something was done. A
 * `danger` one stays until it is closed (give it a `duration` to change that).
 * Callable from anywhere (a handler, a service): the Toaster of UiProvider shows
 * it. What must be read before going on is an Alert, and the error of a dialog
 * goes inside the dialog: a toast under a modal cannot be reached. The same text
 * and tone asked again while it is on screen does not stack: the one there starts
 * its time again.
 *
 * @example
 * ```ts
 * toast('Changes saved', { tone: 'success' });
 * toast('Could not send', { tone: 'danger', description: 'Check your connection' });
 * ```
 *
 * @param message - what happened
 * @param options - the tone (info by default), a second line, how long it stays and how it moves
 *
 * @returns the id of the toast, to dismiss it
 */
export const toast = (
	message: ReactNode,
	{
		description,
		draggable,
		duration,
		motion,
		tone = 'info',
	}: ToastOptions = {},
) => {
	const same = items.find(
		(item) =>
			typeof message === 'string' &&
			item.message === message &&
			item.description === description &&
			item.tone === tone,
	);

	if (same) {
		emit(
			items.map((item) =>
				item === same
					? { ...item, times: (item.times ?? 1) + 1 }
					: item,
			),
		);

		return same.id;
	}

	const id = ++lastId;

	emit([
		...items,
		{
			id,
			description,
			draggable,
			// an error is read at the person's pace: it stays until it is closed
			duration: duration ?? (tone === 'danger' ? 0 : 4500),
			message,
			motion,
			tone,
		},
	]);

	return id;
};

/**
 * Takes a toast away, or all of them.
 *
 * @param id - the toast to dismiss; without it, every toast
 */
export const dismissToast = (id?: number) => {
	emit(id === undefined ? [] : items.filter((item) => item.id !== id));
};

/**
 * The toasts on screen: the same array until one comes or goes.
 *
 * @returns the current toasts, oldest first
 */
export const getToasts = () => items;

/**
 * Listens to the toasts that come and go.
 *
 * @param listener - called after each change
 *
 * @returns the function that stops listening
 */
export const subscribeToasts = (listener: () => void) => {
	listeners.add(listener);

	return () => {
		listeners.delete(listener);
	};
};

/**
 * Sets where the toasts of the app go and how they move, once, as it starts: it wins over the
 * props of the Toaster, which UiProvider mounts. What is not given is the default again.
 *
 * @example
 * ```ts
 * configureToasts({ position: 'top-right', offset: { y: 72 }, motion: { bounce: 0.4 } });
 * ```
 *
 * @param next - the corner, what they keep from the edges and their motion
 */
export const configureToasts = (next: ToastSettings = {}) => {
	settings = next;

	for (const listener of settingsListeners) listener();
};

/**
 * What `configureToasts()` said.
 *
 * @returns the same object until it is said again
 */
export const getToastSettings = () => settings;

/**
 * Listens to what `configureToasts()` says.
 *
 * @param listener - called after each change
 *
 * @returns the function that stops listening
 */
export const subscribeToastSettings = (listener: () => void) => {
	settingsListeners.add(listener);

	return () => {
		settingsListeners.delete(listener);
	};
};
