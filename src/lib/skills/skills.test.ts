import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import mixedTopics from '$lib/quiz/mixedTopics';
import { getOtherMaterials } from '$lib/quiz/materials';
import { getMasterJsQuestions, getQuestions } from '$lib/server/quiz/data';
import { getMissingSkills, getSkill, jsSkills, placeSkills } from './tree';
import { isPass, readProgress, recordResult } from './progress';

const fromCenter = ({ x, y }: { x: number; y: number }) => Math.hypot(x - 50, y - 50);

describe('skill tree', () => {
	it('has questions for every skill', () => {
		for (const skill of jsSkills) {
			expect((mixedTopics[skill.topic]?.() ?? getQuestions(skill.topic)).length).toBeGreaterThan(0);
		}
	});

	it('makes every skill a base skill except inheritance, which grows from "this"', () => {
		const children = jsSkills.filter((skill) => skill.parent);
		expect(children).toEqual([
			expect.objectContaining({ topic: 'jsInheritance', parent: 'jsThis' })
		]);
	});

	it('puts base skills on the outer edge and children closer to the center', () => {
		const placed = placeSkills(jsSkills);
		const base = placed.filter((skill) => !skill.parent && !skill.master).map(fromCenter);
		const child = placed.find((skill) => skill.parent)!;
		expect(Math.max(...base) - Math.min(...base)).toBeLessThan(0.1);
		expect(fromCenter(child)).toBeLessThan(Math.min(...base));
	});
});

describe('locks', () => {
	const covered = (...topics: string[]) =>
		Object.fromEntries(topics.map((topic) => [topic, { best: 95, covered: true }]));
	const missing = (topic: string, ...topics: string[]) =>
		getMissingSkills(getSkill(topic)!, covered(...topics)).map((skill) => skill.topic);

	it('opens a skill once the one it follows from is covered', () => {
		expect(missing('jsThis')).toEqual([]);
		expect(missing('jsInheritance', 'jsScope')).toEqual(['jsThis']);
		expect(missing('jsInheritance', 'jsThis')).toEqual([]);
	});

	it('opens the master test once every other skill is covered', () => {
		const others = jsSkills.filter((skill) => !skill.master).map((skill) => skill.topic);
		expect(missing('jsMaster')).toEqual(others);
		expect(missing('jsMaster', ...others.slice(1))).toEqual([others[0]]);
		expect(missing('jsMaster', ...others)).toEqual([]);
	});
});

describe('master test', () => {
	it('has 25 different questions and changes between attempts', () => {
		const first = getMasterJsQuestions();
		expect(new Set(first).size).toBe(25);
		expect(getMasterJsQuestions()).not.toEqual(first);
	});
});

describe('getOtherMaterials', () => {
	it('lists each material once, without the ones for wrong answers', () => {
		const questions = getQuestions('jsThis');
		const all = new Set(questions.flatMap((q) => q.sources));
		const correct = questions.map((_, i) => i > 0);
		const others = getOtherMaterials(questions, correct);
		expect(others.length).toBe(new Set(others).size);
		expect(others.some((source) => questions[0].sources.includes(source))).toBe(false);
		expect(others.length + new Set(questions[0].sources).size).toBe(all.size);
	});
});

describe('progress', () => {
	beforeEach(() => {
		const store = new Map<string, string>();
		vi.stubGlobal('localStorage', {
			getItem: (key: string) => store.get(key) ?? null,
			setItem: (key: string, value: string) => store.set(key, value)
		});
	});
	afterEach(() => vi.unstubAllGlobals());

	it('passes at exactly 85%', () => {
		expect(isPass(17, 20)).toBe(true);
		expect(isPass(16, 20)).toBe(false);
		expect(isPass(22, 25)).toBe(true);
		expect(isPass(21, 25)).toBe(false);
		expect(isPass(0, 0)).toBe(false);
	});

	it('keeps a skill covered, with its best score, after a worse attempt', () => {
		recordResult('jsThis', 17, 20);
		recordResult('jsThis', 5, 20);
		expect(readProgress().jsThis).toEqual({ best: 85, covered: true });
		recordResult('jsScope', 16, 20);
		expect(readProgress().jsScope).toEqual({ best: 80, covered: false });
	});

	it('covers a skill whose saved score passes the current mark', () => {
		localStorage.setItem('skillProgress', '{"jsThis":{"best":90,"covered":false}}');
		expect(readProgress().jsThis).toEqual({ best: 90, covered: true });
	});

	it('ignores unreadable saved progress', () => {
		localStorage.setItem('skillProgress', '{broken');
		expect(readProgress()).toEqual({});
	});
});
