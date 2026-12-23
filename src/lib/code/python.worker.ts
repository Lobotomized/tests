import type { loadPyodide as LoadPyodide } from 'pyodide';
import harness from './harness.py?raw';
import { createLog } from './log';
import type { RunEvent, RunRequest } from './types';

// Loading Python takes a moment, so this worker is kept and used for many runs.

type Harness = (
	code: string,
	tests: string,
	log: ReturnType<typeof createLog>,
	onResult: (index: number, result: string) => void
) => Promise<string>;

const post = (event: RunEvent) => self.postMessage(event);

async function load(): Promise<Harness> {
	const folder = new URL('/pyodide/', self.location.origin).href;
	const { loadPyodide } = (await import(/* @vite-ignore */ `${folder}pyodide.mjs`)) as {
		loadPyodide: typeof LoadPyodide;
	};
	// There is nowhere to type input, so input() raises EOFError.
	const pyodide = await loadPyodide({ indexURL: folder, stdin: () => null as unknown as string });
	const scope = pyodide.globals.get('dict')();
	pyodide.runPython(harness, { globals: scope });
	return scope.get('run');
}

const loading = load();
// Reported when the visitor runs something.
loading.catch(() => {});

self.onmessage = async ({ data }: MessageEvent<RunRequest>) => {
	let run: Harness;
	try {
		run = await loading;
	} catch (error) {
		console.error(error);
		post({
			type: 'done',
			error: 'Python could not be loaded. Check your connection and run it again.',
			broken: true
		});
		return;
	}

	post({ type: 'started' });
	try {
		const error = await run(
			data.code,
			JSON.stringify(data.tests),
			createLog(post),
			(index, result) => post({ type: 'result', index, result: JSON.parse(result) })
		);
		post({ type: 'done', error: error || undefined });
	} catch (error) {
		post({ type: 'done', error: `Python crashed: ${error}`, broken: true });
	}
};
