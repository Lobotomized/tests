import { createLog } from './log';
import type { RunEvent, RunRequest, TestCase, TestResult } from './types';
import { format, isEqual } from './values';

// Runs one solution, then the page throws this worker away.

const post = (event: RunEvent) => self.postMessage(event);
const log = createLog(post);

const AsyncFunction = (async () => {}).constructor as new (body: string) => () => Promise<unknown>;

/** Lines the browser adds above the code when it builds a function from text. */
const addedLines =
	Number(
		/probe\.js:(\d+)/.exec(
			new Function('return new Error().stack\n//# sourceURL=probe.js')()
		)?.[1] ?? 1
	) - 1;

function describe(error: unknown): string {
	if (!(error instanceof Error)) return `Uncaught ${format(error)}`;
	const line = /solution\.js:(\d+)/.exec(error.stack ?? '')?.[1];
	return `${error.name}: ${error.message}${line ? ` (line ${Number(line) - addedLines})` : ''}`;
}

function captureConsole() {
	const write =
		(stream: 'out' | 'err') =>
		(...values: unknown[]) =>
			log(
				stream,
				values.map((value) => (typeof value === 'string' ? value : format(value))).join(' ') + '\n'
			);
	const out = write('out');
	const err = write('err');
	Object.assign(console, { log: out, info: out, debug: out, dir: out, table: out });
	Object.assign(console, { warn: err, error: err });
}

/** Keeps count of the timers the code starts, so a run lasts until they have all fired. */
function trackTimers() {
	const pending = new Set<number>();
	let whenIdle = () => {};
	const settle = (id: number) => {
		if (pending.delete(id) && pending.size === 0) whenIdle();
	};
	const { setTimeout, setInterval, clearTimeout, clearInterval } = self;
	type Callback = (...args: unknown[]) => void;

	Object.assign(self, {
		setTimeout: (callback: Callback, delay?: number, ...args: unknown[]) => {
			const id: number = setTimeout(() => {
				try {
					callback(...args);
				} finally {
					settle(id);
				}
			}, delay);
			pending.add(id);
			return id;
		},
		setInterval: (callback: Callback, delay?: number, ...args: unknown[]) => {
			const id: number = setInterval(callback, delay, ...args);
			pending.add(id);
			return id;
		},
		clearTimeout: (id: number) => {
			clearTimeout(id);
			settle(id);
		},
		clearInterval: (id: number) => {
			clearInterval(id);
			settle(id);
		}
	});

	const nextTurn = () => new Promise<void>((done) => setTimeout(done, 0));
	return async () => {
		// Errors in promises are only reported after the current turn.
		await nextTurn();
		while (pending.size > 0) {
			await new Promise<void>((done) => (whenIdle = done));
			await nextTurn();
		}
	};
}

const asExpression = (text: string) => `(${text.trim().replace(/;+$/, '')}\n)`;

async function runTest(
	evaluate: (expression: string) => unknown,
	{ call, expected }: TestCase
): Promise<TestResult> {
	try {
		const actual = await evaluate(asExpression(call));
		// Written down now, because evaluating the expected value could change it.
		const result: TestResult = { actual: format(actual) };
		if (expected.trim()) {
			const wanted = await evaluate(asExpression(expected));
			result.expected = format(wanted);
			result.passed = isEqual(actual, wanted);
		}
		return result;
	} catch (error) {
		return { passed: false, error: describe(error) };
	}
}

self.onmessage = async ({ data }: MessageEvent<RunRequest>) => {
	captureConsole();
	const timersDone = trackTimers();
	self.addEventListener('error', (event) => {
		event.preventDefault();
		log('err', describe(event.error) + '\n');
	});
	self.addEventListener('unhandledrejection', (event) => {
		event.preventDefault();
		log('err', describe(event.reason) + '\n');
	});

	post({ type: 'started' });
	try {
		// The returned function sees everything the solution declares.
		const program = new AsyncFunction(
			`${data.code}\n;return function () { return eval(arguments[0]); };\n//# sourceURL=solution.js`
		);
		const evaluate = await program();
		if (typeof evaluate !== 'function') {
			throw new Error('The code has a "return" outside a function, so the tests could not run.');
		}
		for (const [index, test] of data.tests.entries()) {
			const result = await runTest(evaluate as (expression: string) => unknown, test);
			post({ type: 'result', index, result });
		}
		await timersDone();
		post({ type: 'done' });
	} catch (error) {
		post({ type: 'done', error: describe(error) });
	}
};
