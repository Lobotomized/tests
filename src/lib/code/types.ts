export type Language = 'javascript' | 'python';

export const languageNames: Record<Language, string> = {
	javascript: 'JavaScript',
	python: 'Python'
};

/** Both sides are expressions in the language of the solution, such as `add(2, 3)` and `5`. */
export type TestCase = {
	call: string;
	/** Left empty, the test only shows what the call returns. */
	expected: string;
};

export type LanguageSetup = {
	/** What the editor holds before the visitor types anything. */
	starter: string;
	tests: TestCase[];
};

export type Task = {
	/** The last part of the address: `/code/<slug>`. */
	slug: string;
	title: string;
	/** Plain text. Line breaks are kept. */
	description: string;
	/** A task can support one language or both. */
	languages: Partial<Record<Language, LanguageSetup>>;
};

export type TestResult = {
	/** Missing when the test has no expected value. */
	passed?: boolean;
	actual?: string;
	expected?: string;
	error?: string;
};

export type RunRequest = { code: string; tests: TestCase[] };

export type RunEvent =
	/** The language has loaded and the code is starting. */
	| { type: 'started' }
	| { type: 'log'; stream: 'out' | 'err'; text: string }
	| { type: 'result'; index: number; result: TestResult }
	/** `broken` means the worker can't be used for another run. */
	| { type: 'done'; error?: string; broken?: boolean };
