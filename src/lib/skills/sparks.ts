/** A dab of paint, in the units of the tree's 100 x 100 drawing. */
export type Spark = {
	x: number;
	y: number;
	rx: number;
	ry: number;
	turn: number;
	/** Which of the painting's spark colors it takes. */
	tone: 'gold' | 'ember' | 'pale';
	opacity: number;
};

type Point = { x: number; y: number };

// A fixed seed for each drawing, so the server and the browser render identical markup.
function makeRandom(seed: number) {
	let state = seed;
	return () => (state = (state * 16807) % 2147483647) / 2147483647;
}

const round = (value: number) => Number(value.toFixed(2));

function makeSpark(random: () => number, x: number, y: number, scale: number): Spark {
	const size = (0.14 + random() ** 3 * 0.34) * scale;
	const tone = random();
	return {
		x: round(x),
		y: round(y),
		rx: round(size),
		ry: round(size * (0.5 + random() * 0.4)),
		turn: Math.round(random() * 180),
		tone: tone < 0.68 ? 'gold' : tone < 0.86 ? 'ember' : 'pale',
		opacity: round(0.45 + random() * 0.55)
	};
}

/** Leans towards 0, so most sparks stay close to the line and a few drift off. */
const drift = (random: () => number, spread: number) =>
	(random() - 0.5) * 2 * random() * random() * spread;

/** Sparks scattered around a circle in the middle of the tree. */
export function ringOfSparks(radius: number, seed: number): Spark[] {
	const random = makeRandom(seed);
	return Array.from({ length: Math.round(radius * 5) }, () => {
		const angle = random() * Math.PI * 2;
		const distance = radius + drift(random, 1.6);
		return makeSpark(
			random,
			50 + distance * Math.cos(angle),
			50 + distance * Math.sin(angle),
			0.75
		);
	});
}

/** A trail of sparks from one skill to the next. */
export function trailOfSparks(from: Point, to: Point, seed: number): Spark[] {
	const random = makeRandom(seed);
	const length = Math.hypot(to.x - from.x, to.y - from.y);
	const across = { x: -(to.y - from.y) / length, y: (to.x - from.x) / length };
	return Array.from({ length: Math.round(length * 3.4) }, () => {
		const along = random();
		const off = drift(random, 3.2);
		return makeSpark(
			random,
			from.x + (to.x - from.x) * along + across.x * off,
			from.y + (to.y - from.y) * along + across.y * off,
			1
		);
	});
}

/** The burst around a covered skill. */
export function burstOfSparks(center: Point, reach: number, seed: number): Spark[] {
	const random = makeRandom(seed);
	return Array.from({ length: 34 }, () => {
		const angle = random() * Math.PI * 2;
		const distance = 2.4 + random() ** 1.6 * reach;
		return makeSpark(
			random,
			center.x + distance * Math.cos(angle),
			center.y + distance * Math.sin(angle),
			1
		);
	});
}
