import type { Language, TestCase } from './types';

/** What a visitor has typed. It stays in their browser. */
export type Draft = { code: string; tests: TestCase[] };

const key = (slug: string, language: Language) => `code:${slug}:${language}`;

export function readDraft(slug: string, language: Language): Draft | undefined {
	try {
		const draft = JSON.parse(localStorage.getItem(key(slug, language)) ?? 'null');
		if (typeof draft?.code === 'string' && Array.isArray(draft.tests)) return draft;
	} catch {
		// Storage is blocked or damaged: start from the original code.
	}
}

export function saveDraft(slug: string, language: Language, draft: Draft) {
	try {
		localStorage.setItem(key(slug, language), JSON.stringify(draft));
	} catch {
		// Storage is full or blocked: the code still runs, it just isn't kept.
	}
}

export function clearDraft(slug: string, language: Language) {
	try {
		localStorage.removeItem(key(slug, language));
	} catch {
		// Nothing was stored.
	}
}
