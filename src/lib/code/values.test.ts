import { describe, expect, it } from 'vitest';
import { format, isEqual } from './values';

describe('isEqual', () => {
	it.each([
		[
			[1, [2, 3]],
			[1, [2, 3]]
		],
		[
			{ a: 1, b: { c: NaN } },
			{ b: { c: NaN }, a: 1 }
		],
		[new Set([[1], [2]]), new Set([[2], [1]])],
		[new Map([['a', [1]]]), new Map([['a', [1]]])],
		[0, -0],
		[new Date(5), new Date(5)]
	])('treats %o and %o as equal', (a, b) => {
		expect(isEqual(a, b)).toBe(true);
	});

	it.each([
		[1, '1'],
		[null, undefined],
		[
			[1, 2],
			[2, 1]
		],
		[[], {}],
		[{ a: undefined }, {}],
		[new Set([1]), new Set([2])],
		[new Map([['a', 1]]), new Map([['b', 1]])],
		[new Date(5), new Date(6)]
	])('treats %o and %o as different', (a, b) => {
		expect(isEqual(a, b)).toBe(false);
	});

	it('handles values that contain themselves', () => {
		const loop = () => {
			const value: unknown[] = [1];
			value.push(value);
			return value;
		};
		expect(isEqual(loop(), loop())).toBe(true);
		expect(format(loop())).toBe('[1, [Circular]]');
	});
});

describe('format', () => {
	class Dog {
		name = 'Rex';
	}
	it.each([
		['a"b', '"a\\"b"'],
		[[1, 'a', null, undefined], '[1, "a", null, undefined]'],
		[{ a: 1, 'b-c': [2] }, '{ a: 1, "b-c": [2] }'],
		[{}, '{}'],
		[new Dog(), 'Dog { name: "Rex" }'],
		[Dog, '[class Dog]'],
		[new Map([['a', 1]]), 'Map {"a" => 1}'],
		[new TypeError('no'), 'TypeError: no'],
		[Object.create(null), '{}'],
		[10n, '10n']
	])('writes %o', (value, text) => {
		expect(format(value)).toBe(text);
	});
});
