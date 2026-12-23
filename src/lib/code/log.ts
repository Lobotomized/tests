import type { RunEvent } from './types';

const MAX_WRITES = 2000;
const MAX_CHARACTERS = 100_000;

/** Passes printed text to the page, up to a limit, so an endless loop can't freeze the page. */
export function createLog(post: (event: RunEvent) => void) {
	let writes = 0;
	let characters = 0;
	let full = false;

	return (stream: 'out' | 'err', text: string) => {
		if (full || !text) return;
		writes += 1;
		const room = MAX_CHARACTERS - characters;
		characters += text.length;
		if (writes > MAX_WRITES || text.length > room) {
			full = true;
			text = `${writes > MAX_WRITES ? '' : text.slice(0, room)}\n… the rest of the output was cut\n`;
		}
		post({ type: 'log', stream, text });
	};
}
