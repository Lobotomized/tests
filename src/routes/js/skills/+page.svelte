<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import {
		RING_RADII,
		getLinks,
		getMissingSkills,
		jsSkills,
		placeSkills,
		type Skill
	} from '$lib/skills/tree';
	import { PASS_PERCENT, readProgress, type Progress } from '$lib/skills/progress';

	const skills = placeSkills(jsSkills);
	const links = getLinks(skills);
	const ticks = Array.from({ length: 72 }, (_, i) => i * 5);

	let progress = $state<Progress>({});

	onMount(() => {
		progress = readProgress();
	});

	function status(skill: Skill, missing: Skill[]) {
		const saved = progress[skill.topic];
		if (skill.master && missing.length > 0) {
			const others = skills.length - 1;
			return `Locked: ${others - missing.length}/${others}`;
		}
		if (missing.length > 0) return `Locked: cover ${missing.map((m) => m.name).join(', ')} first`;
		if (saved?.covered) return 'Covered';
		return saved ? `Best ${saved.best}%` : 'Not covered';
	}
</script>

<svelte:head><title>Javascript skill tree</title></svelte:head>

<main>
	<a class="back" href={resolve('/')}>← Back</a>
	<h1>Javascript</h1>
	<p class="intro">
		Open a star to take its test. Score {PASS_PERCENT}% and it lights up.
	</p>

	<div class="tree">
		<svg viewBox="0 0 100 100" aria-hidden="true">
			<defs>
				<radialGradient id="core">
					<stop offset="0" stop-color="#9db8f2" stop-opacity="0.35" />
					<stop offset="1" stop-color="#9db8f2" stop-opacity="0" />
				</radialGradient>
			</defs>
			<circle cx="50" cy="50" r="20" fill="url(#core)" />
			{#each RING_RADII as radius (radius)}
				<circle class="ring" cx="50" cy="50" r={radius} />
			{/each}
			<circle class="ring" cx="50" cy="50" r="9" />
			{#each ticks as angle (angle)}
				<line
					class="tick"
					x1="50"
					x2="50"
					y1={50 - RING_RADII[0] - 0.6}
					y2={50 - RING_RADII[0] - (angle % 45 === 0 ? 2.4 : 1.4)}
					transform="rotate({angle} 50 50)"
				/>
			{/each}
			{#each links as { from, to } (from.topic + to.topic)}
				<line
					class="link"
					class:lit={progress[from.topic]?.covered}
					x1={from.x}
					y1={from.y}
					x2={to.x}
					y2={to.y}
				/>
			{/each}
		</svg>

		{#each skills as skill (skill.topic)}
			{@const missing = getMissingSkills(skill, progress)}
			{@const locked = missing.length > 0}
			<!-- A locked skill gets no address. -->
			<!-- eslint-disable svelte/no-navigation-without-resolve -->
			<a
				class="skill"
				class:locked
				class:master={skill.master}
				class:covered={!locked && progress[skill.topic]?.covered}
				class:above={skill.master || (!skill.parent && skill.y < 50)}
				class:right={!skill.parent && !skill.master && skill.x > 50}
				class:beside={skill.parent}
				style:left="{skill.x}%"
				style:top="{skill.y}%"
				aria-disabled={locked}
				href={locked ? undefined : `${resolve('/[topic]', { topic: skill.topic })}?from=skills`}
			>
				<span class="star"></span>
				<span class="label">
					{skill.name}
					<small>{status(skill, missing)}</small>
				</span>
			</a>
			<!-- eslint-enable svelte/no-navigation-without-resolve -->
		{/each}
	</div>
</main>

<style>
	main {
		max-width: 780px;
		margin: 0 auto;
		padding: 1.5rem 1rem 3rem;
		text-align: center;
	}

	.back {
		display: block;
		width: fit-content;
		padding: 0.5rem 0;
		color: #a9b8d6;
	}

	.back:hover {
		color: #fff;
	}

	h1 {
		font-family: Futura, Jost, 'Century Gothic', 'Trebuchet MS', sans-serif;
		font-size: clamp(1.75rem, 6vw, 2.75rem);
		letter-spacing: 0.22em;
		/* Balances the space after the last letter. */
		padding-left: 0.22em;
		text-transform: uppercase;
		color: #f1f5ff;
	}

	.intro {
		margin-top: 0.25rem;
		color: #a9b8d6;
	}

	.tree {
		position: relative;
		width: 100%;
		aspect-ratio: 1;
	}

	svg {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}

	.ring {
		fill: none;
		stroke: #8fa9dc;
		stroke-opacity: 0.28;
		stroke-width: 0.18;
	}

	.tick {
		stroke: #8fa9dc;
		stroke-opacity: 0.4;
		stroke-width: 0.18;
	}

	.link {
		stroke: #a9c1f5;
		stroke-opacity: 0.75;
		stroke-width: 0.4;
	}

	.link.lit {
		stroke: #ffd98a;
		stroke-opacity: 1;
		filter: drop-shadow(0 0 1px #ffb84d);
	}

	.skill {
		position: absolute;
		width: 48px;
		height: 48px;
		margin: -24px 0 0 -24px;
		display: grid;
		place-items: center;
		border-radius: 50%;
		color: #dbe4f5;
	}

	.skill:focus-visible {
		outline: 2px solid #fff;
	}

	.star {
		position: relative;
		width: 16px;
		height: 16px;
		border-radius: 50%;
		border: 2px solid #a9c1f5;
		background: #17223f;
		transition: transform 0.2s ease;
	}

	.skill:hover .star {
		transform: scale(1.35);
	}

	.covered .star {
		border-color: #fff6df;
		background: #fff6df;
		box-shadow:
			0 0 8px 3px #ffe2a3,
			0 0 28px 10px rgba(255, 176, 60, 0.65);
		animation: glow 3s ease-in-out infinite;
	}

	/* The four-pointed flare of a lit star. */
	.covered .star::before,
	.covered .star::after {
		content: '';
		position: absolute;
		left: 50%;
		top: 50%;
		width: 64px;
		height: 2px;
		margin: -1px 0 0 -32px;
		background: linear-gradient(90deg, transparent, #fff1cc, transparent);
	}

	.covered .star::after {
		transform: rotate(90deg);
	}

	@keyframes glow {
		50% {
			box-shadow:
				0 0 11px 4px #ffe2a3,
				0 0 42px 16px rgba(255, 176, 60, 0.75);
		}
	}

	.label {
		position: absolute;
		z-index: 1;
		top: calc(100% + 6px);
		left: 50%;
		/* Leans outward, away from the ring. */
		transform: translateX(-75%);
		white-space: nowrap;
		font-size: clamp(0.875rem, 2.4vw, 1.1rem);
		line-height: 1.25;
	}

	.above .label {
		top: auto;
		bottom: calc(100% + 6px);
	}

	.right .label {
		transform: translateX(-25%);
	}

	/* Inner skills keep their label clear of the line that leads to them. */
	.beside .label {
		top: 60%;
		left: 80%;
		transform: none;
		text-align: left;
	}

	.beside .label small {
		width: 6.25rem;
		white-space: normal;
	}

	.master .star {
		width: 24px;
		height: 24px;
	}

	/* Clear of the lines that meet in the center. */
	.master .label {
		bottom: calc(100% + 14px);
		transform: translateX(-50%);
	}

	.locked .star {
		border-style: dashed;
		border-color: #8795b5;
	}

	.locked .label {
		color: #a9b8d6;
	}

	.locked:hover .star {
		transform: none;
	}

	.label small {
		display: block;
		font-size: 0.75rem;
		color: #a9b8d6;
	}

	.covered .label,
	.covered .label small {
		color: #ffdf9e;
	}

	@media (prefers-reduced-motion: reduce) {
		.covered .star {
			animation: none;
		}

		.star {
			transition: none;
		}
	}
</style>
