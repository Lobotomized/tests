<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import Prism from 'prismjs';
	import 'prismjs/components/prism-javascript';
	import 'prismjs/themes/prism-tomorrow.css';
	import { toYouTubeEmbed } from '$lib/youtube';
	import { PASS_PERCENT, readProgress, type SkillProgress } from '$lib/skills/progress';
	import { topics } from '../../../topics';

	let { data } = $props();
	const { skill, parent, questions } = $derived(data);

	let saved = $state<SkillProgress>();
	const testUrl = $derived(
		`${resolve('/[topic]', { topic: skill.topic })}?questionsNumber=${questions.length}&from=skills`
	);
	const needed = $derived(Math.ceil((questions.length * PASS_PERCENT) / 100));

	onMount(() => {
		saved = readProgress()[skill.topic];
	});

	const highlight = (code: string) =>
		Prism.highlight(code.trim(), Prism.languages.javascript, 'javascript');
</script>

<svelte:head><title>{topics[skill.topic]}</title></svelte:head>

<main>
	<a class="back" href={resolve('/js/skills')}>← Skill tree</a>

	<header class:covered={saved?.covered}>
		<h1>{topics[skill.topic]}</h1>
		{#if parent}
			<p>
				Builds on
				<a class="parent" href={resolve('/js/skills/[skill]', { skill: parent.topic })}
					>{parent.name}</a
				>
			</p>
		{/if}
		<p>
			{#if saved?.covered}
				Skill covered. Your best score is {saved.best}%.
			{:else}
				Answer {needed} of {questions.length} questions correctly to cover this skill.
				{#if saved}Your best score is {saved.best}%.{/if}
			{/if}
		</p>
		<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- resolved in testUrl -->
		<a class="start" href={testUrl}>{saved ? 'Take the test again' : 'Start the test'}</a>
	</header>

	<ol>
		{#each questions as question, i (question.id)}
			<li>
				<h2>Question {i + 1}</h2>
				<p>{question.prompt}</p>
				{#if question.code}
					<!-- eslint-disable-next-line svelte/no-at-html-tags -- Prism escapes the code -->
					<pre class="language-javascript"><code>{@html highlight(question.code)}</code></pre>
				{/if}
				<ul class="options">
					{#each question.options as option, o (o)}
						<li>{option}</li>
					{/each}
				</ul>

				<h3>Related materials</h3>
				{#each question.sources as source, s (s)}
					<details>
						<summary>{source.title}{'url' in source ? ' (video)' : ''}</summary>
						{#if 'url' in source}
							<iframe
								src={toYouTubeEmbed(source.url)}
								title={source.title}
								loading="lazy"
								allow="encrypted-media; picture-in-picture; web-share"
								allowfullscreen
							></iframe>
						{:else}
							<!-- eslint-disable-next-line svelte/no-at-html-tags -- our own text in sources.ts -->
							<div class="text">{@html source.text}</div>
						{/if}
					</details>
				{/each}
			</li>
		{/each}
	</ol>
</main>

<style>
	main {
		max-width: 760px;
		margin: 0 auto;
		padding: 1.5rem 1rem 3rem;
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

	header {
		padding: 1.5rem 0 2.5rem;
		color: #a9b8d6;
	}

	h1 {
		margin-bottom: 0.5rem;
		font-family: Futura, Jost, 'Century Gothic', 'Trebuchet MS', sans-serif;
		font-size: clamp(1.5rem, 5vw, 2.25rem);
		line-height: 1.2;
		color: #f1f5ff;
	}

	.covered h1 {
		color: #ffdf9e;
		text-shadow: 0 0 24px rgba(255, 176, 60, 0.7);
	}

	.parent {
		color: #dbe4f5;
		text-decoration: underline;
	}

	.start {
		display: inline-block;
		margin-top: 1.25rem;
		padding: 0.75rem 1.5rem;
		border-radius: 6px;
		background: #ffd98a;
		color: #1c1505;
		font-weight: 600;
	}

	.start:hover {
		background: #ffe8b8;
	}

	ol > li {
		padding: 1.75rem 0;
		border-top: 1px solid rgba(143, 169, 220, 0.25);
	}

	h2 {
		font-size: 1.125rem;
		font-weight: 600;
		color: #f1f5ff;
	}

	h3 {
		margin: 1.25rem 0 0.5rem;
		font-weight: 600;
		color: #f1f5ff;
	}

	pre {
		margin: 0.75rem 0;
		border-radius: 6px;
		font-size: 0.875rem;
	}

	.options {
		padding-left: 1.25rem;
		list-style: disc;
	}

	details {
		margin-top: 0.5rem;
		border-radius: 6px;
		background: rgba(143, 169, 220, 0.12);
	}

	summary {
		padding: 0.7rem 1rem;
		cursor: pointer;
	}

	.text {
		padding: 0.25rem 1rem 1rem;
		line-height: 1.6;
		overflow-wrap: break-word;
	}

	iframe {
		display: block;
		width: 100%;
		aspect-ratio: 16 / 9;
		border: 0;
		border-radius: 0 0 6px 6px;
	}
</style>
