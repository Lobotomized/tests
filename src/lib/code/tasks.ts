import type { Task } from './types';

/**
 * Coding tasks. Each one gets a page at `/code/<slug>` and a link on `/code`.
 *
 * Example:
 *
 * 	{
 * 		slug: 'sum-of-two',
 * 		title: 'Sum of two numbers',
 * 		description: 'Write a function that returns the sum of a and b.',
 * 		languages: {
 * 			javascript: {
 * 				starter: 'function add(a, b) {\n\t\n}\n',
 * 				tests: [{ call: 'add(2, 3)', expected: '5' }]
 * 			},
 * 			python: {
 * 				starter: 'def add(a, b):\n    pass\n',
 * 				tests: [{ call: 'add(2, 3)', expected: '5' }]
 * 			}
 * 		}
 * 	}
 */
export const tasks: Task[] = [];

/** The open editor at `/code`, where visitors write their own tests. */
export const sandbox: Task = {
	slug: '',
	title: 'Code editor',
	description: '',
	languages: {
		javascript: {
			starter: 'function add(a, b) {\n\treturn a + b;\n}\n',
			tests: [{ call: 'add(2, 3)', expected: '5' }]
		},
		python: {
			starter: 'def add(a, b):\n    return a + b\n',
			tests: [{ call: 'add(2, 3)', expected: '5' }]
		}
	}
};
