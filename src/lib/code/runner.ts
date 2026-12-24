import JavascriptWorker from './javascript.worker?worker';
import PythonWorker from './python.worker?worker';
import type { Language, RunEvent, RunRequest } from './types';

export const TIME_LIMIT_SECONDS = 10;

/** Runs code in a background worker of the visitor's own browser. */
export function createRunner() {
	let python: Worker | undefined;
	let cancel: (() => void) | undefined;

	/** Starts loading Python early, so the first run is quick. */
	function prepare(language: Language) {
		if (language === 'python') python ??= new PythonWorker();
	}

	/** Every event reaches `onEvent`, and `done` always comes last. */
	function run(language: Language, request: RunRequest, onEvent: (event: RunEvent) => void) {
		cancel?.();
		prepare(language);
		const worker = language === 'python' ? python! : new JavascriptWorker();
		let timer: ReturnType<typeof setTimeout> | undefined;

		function finish(error: string | undefined, reusable: boolean) {
			clearTimeout(timer);
			cancel = undefined;
			worker.onmessage = worker.onerror = null;
			if (language !== 'python' || !reusable) {
				worker.terminate();
				if (worker === python) python = undefined;
			}
			onEvent({ type: 'done', error });
		}

		cancel = () => finish('Stopped.', false);
		worker.onerror = (event) => {
			event.preventDefault();
			finish(`The code could not be run. ${event.message ?? ''}`.trim(), false);
		};
		worker.onmessage = ({ data }: MessageEvent<RunEvent>) => {
			if (data.type === 'done') return finish(data.error, !data.broken);
			if (data.type === 'started') {
				timer = setTimeout(
					() =>
						finish(
							`Stopped after ${TIME_LIMIT_SECONDS} seconds. Look for a loop, timer or promise that never ends.`,
							false
						),
					TIME_LIMIT_SECONDS * 1000
				);
			}
			onEvent(data);
		};
		worker.postMessage(request);
	}

	return {
		prepare,
		run,
		stop: () => cancel?.(),
		dispose() {
			cancel?.();
			python?.terminate();
			python = undefined;
		}
	};
}
