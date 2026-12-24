import { error } from '@sveltejs/kit';

// The React section is hidden. Delete this file, take 'reactTest' out of hiddenTopics
// in topics.ts and link to /react from the home page to bring it back.
export function load() {
	error(404, 'Not found');
}
