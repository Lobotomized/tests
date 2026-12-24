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
	import { burstOfSparks, ringOfSparks, trailOfSparks, type Spark } from '$lib/skills/sparks';

	const skills = placeSkills(jsSkills);
	const links = getLinks(skills);
	const rings = RING_RADII.map((radius, i) => ({ radius, sparks: ringOfSparks(radius, 11 + i) }));
	const trails = links.map(({ from, to }, i) => ({
		from,
		to,
		sparks: trailOfSparks(from, to, 101 + i)
	}));
	const bursts = skills.map((skill, i) => ({
		topic: skill.topic,
		sparks: burstOfSparks(skill, skill.master ? 9 : 6, 201 + i)
	}));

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

{#snippet dabs(sparks: Spark[])}
	{#each sparks as spark, i (i)}
		<ellipse
			class={spark.tone}
			rx={spark.rx}
			ry={spark.ry}
			opacity={spark.opacity}
			transform="translate({spark.x} {spark.y}) rotate({spark.turn})"
		/>
	{/each}
{/snippet}

<svelte:head><title>Javascript skill tree</title></svelte:head>

<main>
	<a class="back" href={resolve('/')}>← Back</a>
	<h1>Javascript</h1>
	<p class="intro">
		Open a spark to take its test. Score {PASS_PERCENT}% and it lights up.
	</p>

	<div class="tree">
		<svg viewBox="0 0 100 100" aria-hidden="true">
			{#each rings as { radius, sparks } (radius)}
				<circle class="ring" cx="50" cy="50" r={radius} />
				<g class="faint">{@render dabs(sparks)}</g>
			{/each}
			{#each trails as { from, to, sparks } (from.topic + to.topic)}
				{@const lit = progress[from.topic]?.covered}
				<line class="link" class:lit x1={from.x} y1={from.y} x2={to.x} y2={to.y} />
				<g class:unlit={!lit}>{@render dabs(sparks)}</g>
			{/each}
			{#each bursts as { topic, sparks } (topic)}
				{#if progress[topic]?.covered}
					<g>{@render dabs(sparks)}</g>
				{/if}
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
		--serif: 'Iowan Old Style', 'Palatino Linotype', Palatino, 'Book Antiqua', Georgia, serif;
		--muted: #c9cbb4;
		--gold: #f0b548;
		--ember: #dd6a2b;
		max-width: 780px;
		margin: 0 auto;
		padding: 1.5rem 1rem 3rem;
		text-align: center;
	}

	.back {
		display: block;
		width: fit-content;
		padding: 0.5rem 0;
		color: var(--muted);
	}

	.back:hover {
		color: #fff;
	}

	h1 {
		font-family: var(--serif);
		font-size: clamp(2.5rem, 8vw, 4rem);
		line-height: 1.1;
		color: #f6efd8;
	}

	.intro {
		margin-top: 0.25rem;
		color: var(--muted);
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

	.gold {
		fill: var(--gold);
	}

	.ember {
		fill: var(--ember);
	}

	.pale {
		fill: #e6e6b8;
	}

	.ring {
		fill: none;
		stroke: #b9c4a4;
		stroke-opacity: 0.22;
		stroke-width: 0.15;
	}

	.faint {
		opacity: 0.5;
	}

	/* A trail nobody has lit yet is only smoke. */
	.unlit {
		opacity: 0.45;
	}

	.unlit ellipse {
		fill: #aeb9a0;
	}

	.link {
		stroke: #b9c4a4;
		stroke-opacity: 0.45;
		stroke-width: 0.2;
	}

	.link.lit {
		stroke: var(--gold);
		stroke-opacity: 0.6;
	}

	.skill {
		position: absolute;
		width: 48px;
		height: 48px;
		margin: -24px 0 0 -24px;
		display: grid;
		place-items: center;
		border-radius: 50%;
		color: #efe8d2;
	}

	.skill:focus-visible {
		outline: 2px solid #fff;
	}

	.star {
		width: 18px;
		height: 18px;
		/* Uneven, like a dab of a brush. */
		border-radius: 52% 48% 55% 45% / 48% 56% 44% 52%;
		border: 2px solid #d5dcc0;
		background: #1a2a20;
		transition: transform 0.2s ease;
	}

	.skill:hover .star {
		transform: scale(1.35);
	}

	.covered .star {
		border-color: var(--gold);
		background: #fff3cf;
		box-shadow:
			0 0 10px 3px var(--gold),
			0 0 34px 12px rgba(221, 106, 43, 0.6);
		animation: glow 3s ease-in-out infinite;
	}

	@keyframes glow {
		50% {
			box-shadow:
				0 0 13px 5px var(--gold),
				0 0 48px 18px rgba(221, 106, 43, 0.7);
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
		font-size: clamp(1rem, 2.6vw, 1.3rem);
		line-height: 1.25;
		font-family: var(--serif);
		text-shadow:
			0 0 6px #0c150f,
			0 0 14px #0c150f;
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
		width: 28px;
		height: 28px;
	}

	/* Clear of the lines that meet in the center. */
	.master .label {
		bottom: calc(100% + 14px);
		transform: translateX(-50%);
	}

	.locked .star {
		border-style: dashed;
		border-color: #98a58c;
	}

	.locked .label {
		color: var(--muted);
	}

	.locked:hover .star {
		transform: none;
	}

	.label small {
		display: block;
		font-family: ui-sans-serif, system-ui, sans-serif;
		font-size: 0.75rem;
		color: var(--muted);
	}

	.covered .label,
	.covered .label small {
		color: #ffd98a;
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
