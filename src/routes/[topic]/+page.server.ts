import { getQuestions } from '$lib/server/quiz/data';
import mixedTopics from '$lib/quiz/mixedTopics'
import { error } from '@sveltejs/kit';
import { hiddenTopics } from '../topics';
import { MASTER_TOPIC } from '$lib/skills/tree';

function getRandomSubset<T>(arr: T[], size: number): T[] {
	if (size >= arr.length) return [...arr];
	const shuffled = [...arr];
	for (let i = shuffled.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
	}
	return shuffled.slice(0, size);
}


export function load({ params, url }: { params: { topic: string }; url: URL }) {
	const topic = params.topic || '';
	// The skill tree is unlisted: only tests started from it mention it.
	const fromSkillTree = topic === MASTER_TOPIC || url.searchParams.get('from') === 'skills';
	// A test started from the skill tree always has every question of its topic.
	const questionsNumber = fromSkillTree ? Infinity : Number(url.searchParams.get('questionsNumber')) || 20;
	if (hiddenTopics.has(topic)) error(404, 'Test not found');
	let arrToPick = mixedTopics[topic] ? mixedTopics[topic]() : getQuestions(topic)
	if (!arrToPick) error(404, 'Test not found');
	const topicSize = arrToPick.length;
	if(questionsNumber){
		arrToPick = getRandomSubset(arrToPick,questionsNumber)
	}

	return {
		questions: arrToPick,
		topic,
		// Only a test with every question of one topic, or the master test, can cover a skill.
		isFullTest:
			topic === MASTER_TOPIC || (!mixedTopics[topic] && arrToPick.length === topicSize),
		fromSkillTree,
		// Prevent caching by setting cache headers
		headers: {
			'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
			'Pragma': 'no-cache',
			'Expires': '0'
		}
	};
}
