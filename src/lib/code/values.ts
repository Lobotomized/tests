const MAX_ITEMS = 100;
const MAX_DEPTH = 6;

const isObject = (value: unknown): value is object => typeof value === 'object' && value !== null;
const tag = (value: object) => Object.prototype.toString.call(value);

/** Writes a value the way it would look in code. */
export function format(value: unknown, parents: object[] = []): string {
	if (typeof value === 'string') return JSON.stringify(value);
	if (typeof value === 'bigint') return `${value}n`;
	if (Object.is(value, -0)) return '-0';
	if (typeof value === 'function') {
		const isClass = /^class\b/.test(Function.prototype.toString.call(value));
		return `[${isClass ? 'class' : 'Function'} ${value.name || '(anonymous)'}]`;
	}
	if (!isObject(value)) return String(value);
	if (parents.includes(value)) return '[Circular]';
	if (value instanceof Error) return `${value.name}: ${value.message}`;
	if (value instanceof Date) return isNaN(+value) ? 'Invalid Date' : value.toISOString();
	if (value instanceof RegExp) return String(value);
	if (value instanceof Promise) return 'Promise {}';

	const inside = [...parents, value];
	const tooDeep = inside.length > MAX_DEPTH;
	const list = (items: unknown[], write: (item: never) => string) => {
		if (tooDeep) return '…';
		const shown = items.slice(0, MAX_ITEMS).map((item) => write(item as never));
		if (items.length > MAX_ITEMS) shown.push(`… ${items.length - MAX_ITEMS} more`);
		return shown.join(', ');
	};
	const nested = (item: unknown) => format(item, inside);

	if (Array.isArray(value)) return `[${list(Array.from(value), nested)}]`;
	if (ArrayBuffer.isView(value) && !(value instanceof DataView)) {
		return `${value.constructor.name} [${list(Array.from(value as Uint8Array), nested)}]`;
	}
	if (value instanceof Set) return `Set {${list([...value], nested)}}`;
	if (value instanceof Map) {
		const entry = ([key, item]: [unknown, unknown]) => `${nested(key)} => ${nested(item)}`;
		return `Map {${list([...value], entry)}}`;
	}

	const property = ([key, item]: [string, unknown]) =>
		`${/^[\w$]+$/.test(key) ? key : JSON.stringify(key)}: ${nested(item)}`;
	const body = list(Object.entries(value), property);
	const name = Object.getPrototypeOf(value)?.constructor?.name;
	return `${name && name !== 'Object' ? `${name} ` : ''}${body ? `{ ${body} }` : '{}'}`;
}

/** Compares by content, so two separate arrays or objects with the same values are equal. */
export function isEqual(a: unknown, b: unknown, seen: [object, object][] = []): boolean {
	if (a === b || Object.is(a, b)) return true;
	if (!isObject(a) || !isObject(b) || tag(a) !== tag(b)) return false;
	if (seen.some(([x, y]) => x === a && y === b)) return true;
	const inside: [object, object][] = [...seen, [a, b]];
	const same = (x: unknown, y: unknown) => isEqual(x, y, inside);

	if (a instanceof Date) return Object.is(+a, +(b as Date));
	if (a instanceof RegExp) return String(a) === String(b);
	if (a instanceof Error) {
		return a.name === (b as Error).name && a.message === (b as Error).message;
	}
	if (a instanceof Promise) return false;
	if (a instanceof Set) {
		const other = b as Set<unknown>;
		return (
			a.size === other.size &&
			[...a].every(
				(item) => other.has(item) || [...other].some((candidate) => same(item, candidate))
			)
		);
	}
	if (a instanceof Map) {
		const other = b as Map<unknown, unknown>;
		return (
			a.size === other.size &&
			[...a].every(([key, item]) =>
				other.has(key)
					? same(item, other.get(key))
					: [...other].some(([k, v]) => same(key, k) && same(item, v))
			)
		);
	}
	if (Array.isArray(a) && a.length !== (b as unknown[]).length) return false;

	const keys = Object.keys(a);
	return (
		keys.length === Object.keys(b).length &&
		keys.every(
			(key) =>
				Object.hasOwn(b, key) &&
				same((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key])
		)
	);
}
