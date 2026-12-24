<script lang="ts">
	import QuestionCard from '$lib/components/QuestionCard.svelte';
	import type { QuestionPublic, GradeResult } from '$lib/quiz/types';
	import type { TextSource, VideoSource } from '$lib/server/quiz/sources.js';
	import mixedTopicsSet from '$lib/mixedTopicsSet.js';
	import { resolve } from '$app/paths';

	import { onMount } from 'svelte';
	import { topics } from '../topics.js';
	import IncorrectSource from '$lib/components/IncorrectSource.svelte';
	import IncorrectSources from '$lib/components/IncorrectSources.svelte';
	import { getOtherMaterials } from '$lib/quiz/materials';
	import { getMissingSkills, getSkill, type Skill } from '$lib/skills/tree';
	import { PASS_PERCENT, isPass, readProgress, recordResult } from '$lib/skills/progress';

	let { data } = $props();
	// svelte-ignore state_referenced_locally
		const questions: QuestionPublic[] = data.questions;
	// svelte-ignore state_referenced_locally
		const topic: string = data.topic || '';
	let incorrectSources = $state<(VideoSource | TextSource)[]>([]);
	let selections = $state<number[]>(Array(questions.length).fill(-1));
	// svelte-ignore state_referenced_locally
		const skill = data.isFullTest ? getSkill(topic) : undefined;
	let submitted = $state(false);
	let result = $state<GradeResult | null>(null);
	// The rest of the skill's materials, shown after the test below the ones for the mistakes.
	const otherMaterials = $derived(
		data.fromSkillTree && result ? getOtherMaterials(data.questions, result.correct) : []
	);
	let missingSkills = $state<Skill[]>([]);

	let loading = $state(true);
	let error = $state<string | null>(null);
	let currentIndex = $state(0);
	const isInSummary = $derived(currentIndex >= questions.length - 1);
		
	onMount(() => {
		if (skill) missingSkills = getMissingSkills(skill, readProgress());
		loading = false;
	});

	function select(optionIndex: number) {
		if (submitted) return;
		selections[currentIndex] = optionIndex;
	}

	async function submitQuiz() {
		if (submitted) return;
		loading = true;
		error = null;
		const res = await fetch('/api/grade', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ selections, topic:questions })
		});
		nextQuestion();
		loading = false;
		submitted = true;
		if (res.ok) {
			result = await res.json();
			incorrectSources = result?.sources || [];
			// A locked skill can still be practised from the menu, but it can't be covered yet.
			if (skill && result && missingSkills.length === 0) recordResult(topic, result.score, result.total);
		} else {
			error = 'Failed to grade quiz';
		}
	}


	function nextQuestion() {
		if (currentIndex < questions.length) {
			if (submitted || selections[currentIndex] !== -1) {
				currentIndex += 1;
			}
		}
	}

	function prevQuestion() {
		if (currentIndex > 0) {
			currentIndex -= 1;
		}
	}
	function checkMistakes(){
		currentIndex = 0;
	}
	function goToQuestion(q: number){
		currentIndex = q - 1;
	}
</script>

{#if loading || !questions || questions.length === 0}
	<main class="fullscreen loading-container">
		<div class="loader">
			<div class="dot"></div>
			<div class="dot"></div>
			<div class="dot"></div>
		</div>
		<p class="load-text">Loading questions…</p>
	</main>
{:else if skill && data.fromSkillTree && missingSkills.length > 0}
	<main class="fullscreen container">
		<h1>{skill.name} is locked</h1>
		<p class="subtitle">Score {PASS_PERCENT}% on these tests to open it:</p>
		<ul class="missing">
			{#each missingSkills as missing (missing.topic)}
				<li>{missing.name}</li>
			{/each}
		</ul>
		<a class="back" href={resolve('/js/skills')}>← Skill tree</a>
	</main>
{:else}
	<main class="fullscreen container">
		{#if data.fromSkillTree}
			<a class="back" href={resolve('/js/skills')}>← Skill tree</a>
		{/if}
		{#if currentIndex < questions.length}
			<h1>{topics[topic]}</h1>
			<p class="subtitle">Question {currentIndex + 1} of {questions.length}</p>
		{:else}
			<h1>What to study</h1>
			<p class="subtitle">Resources based on your mistakes</p>
		{/if}
		{#if submitted  && currentIndex < questions.length}
			<p class={'status ' + (result && result.correct[currentIndex] ? 'ok' : 'bad')}>
				{result && result.correct[currentIndex] ? 'Correct' : 'Incorrect'}
			</p>
		{/if}
		{#if error}
			<p class="error">{error}</p>
		{/if}
		{#if currentIndex < questions.length}
			
			<div class="question">
				<QuestionCard
					q={questions[currentIndex]}
					selectedIndex={selections[currentIndex]}
					disabled={submitted}
					{submitted}
					isCorrect={result ? result.correct[currentIndex] : undefined}
					correctIndex={result ? result.correctIndices[currentIndex] : undefined}
					onSelect={(i) => select(i)}
					fullscreen={true}
				/>
			</div>
		{:else}
			{#if result}
				<IncorrectSources goToQuestion={goToQuestion} result={result} incorrectSources={result.sources || []} />
				{#if otherMaterials.length > 0}
					<section class="materials">
						<h2>{result.sources.length > 0 ? 'More materials' : 'Materials'} for this skill</h2>
						{#each otherMaterials as source, i (i)}
							<IncorrectSource src={{ source, indices: [] }} />
						{/each}
					</section>
				{/if}
			{/if}
		{/if}
		<div class="actions">
			{#if !submitted}
				{#if !isInSummary}
					<button onclick={nextQuestion} disabled={selections[currentIndex] === -1}>Next</button>
				{:else}
					<button onclick={submitQuiz} disabled={selections.some((s) => s === -1)}>
						Submit Quiz
					</button>
				{/if}
			{:else}
					{#if  currentIndex > questions.length-1}
						<button onclick={checkMistakes} disabled={currentIndex === 0}>Go back to check your mistakes</button>
						<a href={resolve(data.fromSkillTree ? '/js/skills' : '/')}>Do one more test</a>
					{:else}
						<button onclick={prevQuestion} disabled={currentIndex === 0}>Previous</button>
					{/if}
					
					{#if currentIndex < questions.length }
						<button onclick={nextQuestion} disabled={currentIndex === questions.length}>{currentIndex === questions.length - 1 ? "Summary" : "Next"}</button>
					{/if}
				{/if}
		</div>
		{#if submitted && result && currentIndex >= questions.length }
			<section class="summary card">
				<h2>Results</h2>
				<p>You answered {result.score} out of {result.total} correctly.</p>
				{#if skill && data.fromSkillTree}
					{#if isPass(result.score, result.total)}
						<p class="skill-result">Skill covered: {skill.name} now glows in your skill tree.</p>
					{:else}
						<p class="skill-result">You need {PASS_PERCENT}% to cover this skill.</p>
					{/if}
					<a href={resolve('/js/skills')}>See your skill tree</a>
				{/if}
			</section>
		{/if}
	</main>
{/if}

<style>
	:root {
		--bg: #f9fafb;
		--card: #fff;
		--border: rgba(0, 0, 0, 0.1);
		--muted: rgba(0, 0, 0, 0.6);
		--ok: #0f766e;
		--bad: #b00020;
	}
	.container {
		max-width: 900px;
		margin: 0 auto;
		padding: 2rem 1rem;
	}
	.container.fullscreen {
		min-height: 100vh;
		display: flex;
		flex-direction: column;
	}
	.loading-container {
		min-height: 100vh;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		background: linear-gradient(135deg, #f8fafc 0%, #e0f2f1 100%);
	}
	.loader {
		display: flex;
		gap: 0.6rem;
		align-items: center;
		justify-content: center;
		margin-bottom: 0.75rem;
	}
	.dot {
		width: 14px;
		height: 14px;
		border-radius: 50%;
		background: var(--ok);
		animation: bounce 0.9s infinite ease-in-out;
	}
	.dot:nth-child(2) {
		animation-delay: 0.15s;
	}
	.dot:nth-child(3) {
		animation-delay: 0.3s;
	}
	@keyframes bounce {
		0%,
		80%,
		100% {
			transform: translateY(0);
			opacity: 0.8;
		}
		40% {
			transform: translateY(-10px);
			opacity: 1;
		}
	}
	.load-text {
		color: var(--muted);
		font-weight: 500;
	}
	h1 {
		margin-bottom: 0.25rem;
	}
	.subtitle {
		color: var(--muted);
		margin-bottom: 1rem;
	}
	.status {
		margin: 0 0 0.75rem 0;
		font-weight: 600;
	}
	.status.ok {
		color: var(--ok);
	}
	.status.bad {
		color: var(--bad);
	}
	.question {
		flex: 1;
		display: flex;
		flex-direction: column;
	}
	.card {
		background: var(--card);
		border: 1px solid var(--border);
		border-radius: 10px;
		padding: 1rem 1rem;
		margin-bottom: 1rem;
	}
	.study h3 {
		margin: 0.25rem 0 0.5rem 0;
	}
	.study-item {
		margin-bottom: 1rem;
	}
	.video {
		position: relative;
		padding-bottom: 56.25%;
		height: 0;
		overflow: hidden;
		border-radius: 8px;
	}
	.video iframe {
		position: absolute;
		top: 0;
		left: 0;
		width: 100%;
		height: 100%;
		border: 0;
	}
	.actions {
		display: flex;
		gap: 0.5rem;
		margin: 0.5rem 0 1rem 0;
	}
	button, a {
		padding: 0.6rem 0.9rem;
		border: 1px solid transparent;
		border-radius: 8px;
		background: var(--ok);
		color: #fff;
		cursor: pointer;
		transition:
			background-color 120ms ease,
			box-shadow 120ms ease,
			opacity 120ms ease;
		text-decoration: none;
		display: inline-block;
	}
	button:hover:not(:disabled), a:hover:not(:disabled) {
		filter: brightness(1.05);
		box-shadow: 0 2px 6px rgba(0, 0, 0, 0.08);
	}
	button:focus-visible, a:focus-visible {
		outline: 3px solid rgba(15, 118, 110, 0.35);
		outline-offset: 2px;
	}
	button:disabled, a:disabled {
		opacity: 0.55;
		background: #f3f4f6;
		color: inherit;
		border: 1px solid var(--border);
		cursor: not-allowed;
	}
	.secondary {
		background: transparent;
		color: var(--muted);
		border: 1px solid var(--border);
	}
	.summary h2 {
		margin-bottom: 0.25rem;
	}
	.back {
		align-self: flex-start;
		margin-bottom: 1rem;
		background: transparent;
		padding-left: 0;
		color: var(--ok);
	}
	.back:hover:not(:disabled) {
		box-shadow: none;
		text-decoration: underline;
	}
	.missing {
		margin-bottom: 1rem;
		padding-left: 1.25rem;
		list-style: disc;
	}
	.materials h2 {
		margin: 1rem 0 0.25rem;
		font-size: 1.25rem;
		font-weight: 600;
	}
	.skill-result {
		margin: 0.5rem 0 1rem;
	}
	.error {
		color: #b00020;
	}
</style>
