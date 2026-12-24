import { error } from '@sveltejs/kit';
import { getQuestions } from '$lib/server/quiz/data';
import { getSkill } from '$lib/skills/tree';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ params }) => {
	const skill = getSkill(params.skill);
	if (!skill) error(404, 'Skill not found');

	return {
		skill,
		parent: skill.parent ? getSkill(skill.parent) : undefined,
		// The right answers stay on the server: this page is for studying before the test.
		questions: getQuestions(skill.topic).map(({ id, prompt, code, options, sources }) => ({
			id,
			prompt,
			code,
			options,
			sources
		}))
	};
};
