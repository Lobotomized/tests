import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getQuestions } from '$lib/server/quiz/data';
import { jsSkills, placeSkills } from './tree';
import { isPass, readProgress, recordResult } from './progress';

const fromCenter = ({ x, y }: { x: number; y: number }) => Math.hypot(x - 50, y - 50);

describe('skill tree', () => {
	it('has questions for every skill', () => {
		for (const skill of jsSkills) {
			expect(getQuestions(skill.topic).length).toBeGreaterThan(0);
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
		const base = placed.filter((skill) => !skill.parent).map(fromCenter);
		const child = placed.find((skill) => skill.parent)!;
		expect(Math.max(...base) - Math.min(...base)).toBeLessThan(0.1);
		expect(fromCenter(child)).toBeLessThan(Math.min(...base));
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

	it('passes at exactly 95%', () => {
		expect(isPass(19, 20)).toBe(true);
		expect(isPass(18, 20)).toBe(false);
		expect(isPass(0, 0)).toBe(false);
	});

	it('keeps a skill covered, with its best score, after a worse attempt', () => {
		recordResult('jsThis', 19, 20);
		recordResult('jsThis', 5, 20);
		expect(readProgress().jsThis).toEqual({ best: 95, covered: true });
		recordResult('jsScope', 18, 20);
		expect(readProgress().jsScope).toEqual({ best: 90, covered: false });
	});

	it('ignores unreadable saved progress', () => {
		localStorage.setItem('skillProgress', '{broken');
		expect(readProgress()).toEqual({});
	});
});
