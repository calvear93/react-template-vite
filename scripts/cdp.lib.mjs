/**
 * A page of the browser driven through its DevTools port, with nothing but Node: enough to
 * open a page, run code in it, and click and type as a person does (real input events, which
 * is what a measure of an interaction needs).
 */

const KEYS = {
	Enter: { code: 'Enter', key: 'Enter', windowsVirtualKeyCode: 13 },
	Escape: { code: 'Escape', key: 'Escape', windowsVirtualKeyCode: 27 },
	Tab: { code: 'Tab', key: 'Tab', windowsVirtualKeyCode: 9 },
};

/** The longest a call to the browser may take, in ms. */
const CALL_TIMEOUT = 30_000;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Opens a page on the browser listening at `port`.
 *
 * @param port - the DevTools port of the browser
 * @param size - the size of the page, in CSS pixels
 * @param timeout - the longest a call may take, in ms: a browser that hangs or goes away is an
 *   error, never an endless wait
 * @returns the page: `goto`, `evaluate`, `waitFor`, `click`, `hover`, `leave`, `press`, `screenshot`,
 *   `close`.
 *   An element is named by an expression that gives it in the page (`document.querySelector(…)`)
 */
export const openPage = async (
	port,
	size = { height: 800, width: 1280 },
	timeout = CALL_TIMEOUT,
) => {
	const target = await fetch(
		`http://127.0.0.1:${port}/json/new?about:blank`,
		{
			method: 'PUT',
			signal: AbortSignal.timeout(timeout),
		},
	).then((response) => response.json());
	const socket = new WebSocket(target.webSocketDebuggerUrl);
	const pending = new Map();
	let isClosed = false;
	let last = 0;

	await new Promise((resolve, reject) => {
		const settle = (error) => {
			clearTimeout(timer);
			socket.removeEventListener('open', opened);
			socket.removeEventListener('error', left);
			socket.removeEventListener('close', left);

			if (!error) return resolve();

			reject(error);
			socket.close();
		};
		const opened = () => settle();
		const left = () =>
			settle(new Error('The browser went away before the page opened'));
		const timer = setTimeout(
			() =>
				settle(
					new Error(
						`The browser did not open the page in ${timeout} ms`,
					),
				),
			timeout,
		);

		socket.addEventListener('open', opened);
		socket.addEventListener('error', left);
		socket.addEventListener('close', left);
	});
	socket.addEventListener('close', () => {
		isClosed = true;

		for (const { method, reject } of pending.values())
			reject(new Error(`The browser went away during ${method}`));

		pending.clear();
	});
	socket.addEventListener('message', ({ data }) => {
		const message = JSON.parse(data);
		const waiting = pending.get(message.id);

		if (!waiting) return;

		pending.delete(message.id);

		if (message.error) waiting.reject(new Error(message.error.message));
		else waiting.resolve(message.result);
	});

	const send = (method, params = {}) =>
		new Promise((resolve, reject) => {
			if (isClosed) {
				reject(new Error(`The browser went away before ${method}`));
				return;
			}

			const id = ++last;
			const timer = setTimeout(() => {
				pending.delete(id);
				reject(new Error(`${method} got no answer in ${timeout} ms`));
			}, timeout);

			pending.set(id, {
				method,
				reject: (error) => {
					clearTimeout(timer);
					reject(error);
				},
				resolve: (result) => {
					clearTimeout(timer);
					resolve(result);
				},
			});
			socket.send(JSON.stringify({ id, method, params }));
		});

	/** Runs an expression in the page and gives its value; a promise is awaited. */
	const evaluate = async (expression) => {
		const { exceptionDetails, result } = await send('Runtime.evaluate', {
			awaitPromise: true,
			expression,
			returnByValue: true,
		});

		if (exceptionDetails)
			throw new Error(
				exceptionDetails.exception?.description ??
					exceptionDetails.text,
			);

		return result.value;
	};

	/** Waits until an expression is true in the page. */
	const waitFor = async (expression, timeout = 10_000) => {
		for (const from = Date.now(); Date.now() - from < timeout;) {
			if (await evaluate(`Boolean(${expression})`)) return;

			await sleep(50);
		}

		throw new Error(`Never true in the page: ${expression}`);
	};

	/** The middle of the element an expression gives, scrolled into sight when it is not. */
	const middle = async (element) => {
		await waitFor(element);

		return evaluate(`(() => {
			const element = ${element};

			// only as far as it takes: what is in sight stays where the person sees it
			element.scrollIntoView({ behavior: 'instant', block: 'nearest' });

			const box = element.getBoundingClientRect();

			return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
		})()`);
	};

	const mouse = (type, point, more = {}) =>
		send('Input.dispatchMouseEvent', { type, ...point, ...more });

	await send('Page.enable');
	await send('Runtime.enable');
	await send('Emulation.setDeviceMetricsOverride', {
		...size,
		deviceScaleFactor: 1,
		mobile: false,
	});

	return {
		evaluate,
		waitFor,
		hover: async (element) => mouse('mouseMoved', await middle(element)),
		/** Moves the pointer where nothing is under it. */
		leave: () => mouse('mouseMoved', { x: 1, y: size.height - 1 }),
		click: async (element) => {
			const point = await middle(element);
			const button = { button: 'left', clickCount: 1 };

			await mouse('mouseMoved', point);
			await mouse('mousePressed', point, button);
			await mouse('mouseReleased', point, button);
		},
		close: async () => {
			await send('Page.close').catch(() => undefined);
			socket.close();
		},
		goto: async (url) => {
			const { errorText } = await send('Page.navigate', { url });

			if (errorText) throw new Error(`${url} did not open: ${errorText}`);

			await waitFor("document.readyState === 'complete'");
		},
		press: async (name) => {
			const key = KEYS[name];

			if (!key) throw new Error(`No such key here: ${name}`);

			await send('Input.dispatchKeyEvent', {
				type: 'rawKeyDown',
				...key,
			});
			await send('Input.dispatchKeyEvent', { type: 'keyUp', ...key });
		},
		/** A picture of the page, as the bytes of a PNG. */
		screenshot: async () => {
			const { data } = await send('Page.captureScreenshot', {
				format: 'png',
			});

			return Buffer.from(data, 'base64');
		},
	};
};
