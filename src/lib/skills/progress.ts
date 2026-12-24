export const PASS_PERCENT = 85;
const STORAGE_KEY = 'skillProgress';

export type SkillProgress = {
	/** Best score on the full test, in percent. */
	best: number;
	covered: boolean;
};
export type Progress = Record<string, SkillProgress>;

export function isPass(score: number, total: number) {
	return total > 0 && score * 100 >= total * PASS_PERCENT;
}

export function readProgress(): Progress {
	try {
		const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
		if (!stored || typeof stored !== 'object') return {};
		// Scores saved under an earlier, higher pass mark count too.
		return Object.fromEntries(
			Object.entries(stored as Progress).map(([topic, { best, covered }]) => [
				topic,
				{ best, covered: covered || best >= PASS_PERCENT }
			])
		);
	} catch {
		return {};
	}
}

/** Saves a full test's result. A covered skill stays covered after a worse attempt. */
export function recordResult(topic: string, score: number, total: number): SkillProgress {
	const progress = readProgress();
	const previous = progress[topic];
	const updated = {
		best: Math.max(previous?.best ?? 0, Math.floor((score * 100) / total)),
		covered: Boolean(previous?.covered) || isPass(score, total)
	};
	try {
		localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...progress, [topic]: updated }));
	} catch {
		// Storage is full or blocked: the result still shows, it just isn't kept.
	}
	return updated;
}
