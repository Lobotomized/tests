import { topics } from '../../routes/topics';
import type { Progress } from './progress';

export type Skill = {
	/** Topic id, the same one the tests use. */
	topic: string;
	/** Short name shown next to the dot. */
	name: string;
	/** Topic this skill follows from. It stays locked until that skill is covered. */
	parent?: string;
	/** The skill in the center. It stays locked until every other skill is covered. */
	master?: boolean;
};

/** Topic id of the master test. It exists only in the skill tree. */
export const MASTER_TOPIC = 'jsMaster';

/** Base skills sit on the outer edge; a child sits one ring closer to the center than its parent. */
export const jsSkills: Skill[] = [
	{ topic: 'jsAsync', name: 'Asynchronicity' },
	{ topic: 'jsExpressions', name: 'Expressions' },
	{ topic: 'jsScope', name: 'Scope & Closures' },
	{ topic: 'jsThis', name: '"this" keyword' },
	{ topic: 'jsInheritance', name: 'Inheritance', parent: 'jsThis' },
	{ topic: MASTER_TOPIC, name: 'Master JS', master: true }
];

export type PlacedSkill = Skill & { title: string; depth: number; x: number; y: number };

/** Distance from the center for each depth, in percent of the tree's width. */
export const RING_RADII = [36, 20];
const FIRST_ANGLE = -135;

export function getSkill(topic: string) {
	return jsSkills.find((skill) => skill.topic === topic);
}

/** The skills that still have to be covered before this one opens. */
export function getMissingSkills(skill: Skill, progress: Progress): Skill[] {
	return jsSkills.filter(
		(other) =>
			(skill.master ? !other.master : other.topic === skill.parent) &&
			!progress[other.topic]?.covered
	);
}

/** Lines of the tree: from each skill to the one it leads to. */
export function getLinks(skills: PlacedSkill[]) {
	return skills
		.filter((skill) => !skill.master)
		.flatMap((from) => {
			const children = skills.filter((skill) => skill.parent === from.topic);
			const next = children.length > 0 ? children : skills.filter((skill) => skill.master);
			return next.map((to) => ({ from, to }));
		});
}

/** Places every skill on its ring, on the same spoke as the base skill it grows from. */
export function placeSkills(skills: Skill[]): PlacedSkill[] {
	const byTopic = new Map(skills.map((skill) => [skill.topic, skill]));
	const base = skills.filter((skill) => !skill.parent && !skill.master);

	return skills.map((skill) => {
		let root = skill;
		let depth = 0;
		while (root.parent) {
			root = byTopic.get(root.parent)!;
			depth += 1;
		}
		const degrees = FIRST_ANGLE + (360 / base.length) * base.indexOf(root);
		const angle = (degrees * Math.PI) / 180;
		const radius = skill.master ? 0 : RING_RADII[depth];
		return {
			...skill,
			title: topics[skill.topic],
			depth,
			// Rounded so the server and the browser render identical markup.
			x: Number((50 + radius * Math.cos(angle)).toFixed(2)),
			y: Number((50 + radius * Math.sin(angle)).toFixed(2))
		};
	});
}
