import { error } from '@sveltejs/kit';
import { tasks } from '$lib/code/tasks';
import type { PageLoad } from './$types';

export const load: PageLoad = ({ params }) => {
	const task = tasks.find(({ slug }) => slug === params.task);
	if (!task) error(404, 'Task not found');
	return { task };
};
