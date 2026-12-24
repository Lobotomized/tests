import type { TextSource, VideoSource } from '$lib/server/quiz/sources';
import type { QuestionFull } from './types';

type Source = VideoSource | TextSource;

const keyOf = (source: Source) => ('url' in source ? source.url : source.text);

/** The materials of a graded test that no wrong answer already points to, each once. */
export function getOtherMaterials(questions: QuestionFull[], correct: boolean[]): Source[] {
	const seen = new Set(
		questions.flatMap((q, i) => (correct[i] ? [] : q.sources)).map((source) => keyOf(source))
	);
	return questions
		.flatMap((q) => q.sources)
		.filter((source) => !seen.has(keyOf(source)) && seen.add(keyOf(source)));
}
