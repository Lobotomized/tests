<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import { clearDraft, readDraft, saveDraft, type Draft } from '$lib/code/drafts';
	import { createRunner } from '$lib/code/runner';
	import {
		languageNames,
		type Language,
		type RunEvent,
		type Task,
		type TestResult
	} from '$lib/code/types';
	import CodeEditor from './CodeEditor.svelte';

	type Props = {
		task: Task;
		/** Lets the visitor write their own tests. */
		editableTests?: boolean;
		/** Other tasks to link to. */
		links?: Task[];
	};
	let { task, editableTests = false, links = [] }: Props = $props();

	const LANGUAGE_KEY = 'code:language';
	const languages = $derived(
		(Object.keys(languageNames) as Language[]).filter((name) => task.languages[name])
	);

	let language = $state<Language>('javascript');
	let draft = $state<Draft>({ code: '', tests: [] });
	/** Goes up when the editor has to start over with other code. */
	let editorVersion = $state(0);

	let phase = $state<'idle' | 'loading' | 'running'>('idle');
	let output = $state<{ stream: 'out' | 'err'; text: string }[]>([]);
	let results = $state<(TestResult | undefined)[]>([]);
	let error = $state('');
	let finished = $state(false);

	const runner = createRunner();
	const checked = $derived(results.filter((result) => result?.passed !== undefined));
	const passed = $derived(checked.filter((result) => result?.passed).length);
	const total = $derived(
		draft.tests.filter((test) => test.call.trim() && test.expected.trim()).length
	);
	const allPassed = $derived(finished && !error && total > 0 && passed === total);

	function clearRun() {
		runner.stop();
		output = [];
		results = [];
		error = '';
		finished = false;
	}

	function open(name: Language) {
		clearRun();
		language = name;
		const setup = task.languages[name]!;
		const saved = readDraft(task.slug, name);
		draft = {
			code: saved?.code ?? setup.starter,
			tests: ((editableTests && saved?.tests) || setup.tests).map((test) => ({ ...test }))
		};
		editorVersion += 1;
		runner.prepare(name);
	}

	function choose(name: Language) {
		if (name === language) return;
		open(name);
		try {
			localStorage.setItem(LANGUAGE_KEY, name);
		} catch {
			// Storage is blocked: the choice just isn't remembered.
		}
	}

	onMount(() => {
		let remembered: string | null = null;
		try {
			remembered = localStorage.getItem(LANGUAGE_KEY);
		} catch {
			// Storage is blocked: start with the first language.
		}
		open(languages.find((name) => name === remembered) ?? languages[0]);
		return runner.dispose;
	});

	const save = () => saveDraft(task.slug, language, $state.snapshot(draft));

	function reset() {
		if (!confirm('Replace your code with the original? This cannot be undone.')) return;
		clearDraft(task.slug, language);
		open(language);
	}

	function editTests(change: () => void) {
		change();
		// The old results no longer belong to these tests.
		clearRun();
		save();
	}

	function run() {
		if (phase !== 'idle') return;
		clearRun();
		phase = 'loading';
		const positions = draft.tests.flatMap((test, i) => (test.call.trim() ? [i] : []));
		const tests = positions.map((i) => ({ ...draft.tests[i] }));
		runner.run(language, { code: draft.code, tests }, (event: RunEvent) => {
			if (event.type === 'started') phase = 'running';
			else if (event.type === 'log') {
				const last = output.at(-1);
				if (last?.stream === event.stream) last.text += event.text;
				else output.push({ stream: event.stream, text: event.text });
			} else if (event.type === 'result') results[positions[event.index]] = event.result;
			else {
				phase = 'idle';
				error = event.error ?? '';
				finished = true;
			}
		});
	}
</script>

<svelte:head>
	<title>{task.title} | Find my developer weakness</title>
	<style>
		body {
			background: #060a15;
		}
		/* The site footer is drawn for a white page. */
		.footer {
			margin-top: 1.5rem !important;
		}
		.footer a {
			color: #a9b8d6 !important;
		}
	</style>
</svelte:head>

<main>
	<header>
		{#if task.slug}
			<a class="back" href={resolve('/code')}>← Back</a>
		{:else}
			<a class="back" href={resolve('/')}>← Back</a>
		{/if}
		<h1>{task.title}</h1>
	</header>

	<div class="columns">
		<div class="side">
			{#if task.description}
				<section class="panel">
					<h2>Task</h2>
					<p class="description">{task.description}</p>
				</section>
			{/if}

			<section class="panel" aria-labelledby="tests-title">
				<h2 id="tests-title">Tests</h2>
				{#if editableTests}
					<p class="hint">
						Call your function and write what it should return, both in {languageNames[language]}.
					</p>
				{/if}
				<ol class="tests">
					{#each draft.tests as test, i (i)}
						{@const result = results[i]}
						<li
							class="test"
							class:pass={result?.passed === true}
							class:fail={result?.passed === false}
						>
							{#if editableTests}
								<div class="fields">
									<label>
										<span>Call</span>
										<input
											value={test.call}
											spellcheck="false"
											autocapitalize="off"
											autocomplete="off"
											oninput={(event) => {
												const { value } = event.currentTarget;
												editTests(() => (test.call = value));
											}}
										/>
									</label>
									<label>
										<span>Expected</span>
										<input
											value={test.expected}
											spellcheck="false"
											autocapitalize="off"
											autocomplete="off"
											oninput={(event) => {
												const { value } = event.currentTarget;
												editTests(() => (test.expected = value));
											}}
										/>
									</label>
									<button
										class="remove"
										type="button"
										aria-label="Remove test {i + 1}"
										onclick={() => editTests(() => draft.tests.splice(i, 1))}>×</button
									>
								</div>
							{:else}
								<dl>
									<dt>Call</dt>
									<dd>{test.call}</dd>
									<dt>Expected</dt>
									<dd>{test.expected}</dd>
								</dl>
							{/if}
							{#if result}
								<p class="outcome">
									{#if result.passed !== undefined}
										<strong>{result.passed ? 'Passed' : 'Failed'}</strong>
									{/if}
									{#if result.error}
										<code>{result.error}</code>
									{:else}
										Returned <code>{result.actual}</code>
									{/if}
								</p>
							{/if}
						</li>
					{/each}
				</ol>
				{#if editableTests}
					<button
						class="quiet"
						type="button"
						onclick={() => editTests(() => draft.tests.push({ call: '', expected: '' }))}
						>Add a test</button
					>
				{/if}
			</section>

			{#if links.length}
				<nav class="panel" aria-labelledby="tasks-title">
					<h2 id="tasks-title">Tasks</h2>
					<ul class="links">
						{#each links as link (link.slug)}
							<li><a href={resolve('/code/[task]', { task: link.slug })}>{link.title}</a></li>
						{/each}
					</ul>
				</nav>
			{/if}
		</div>

		<div class="work">
			<section class="panel code" aria-label="Code">
				<div class="toolbar">
					<div class="languages" role="group" aria-label="Language">
						{#each languages as name (name)}
							<button type="button" aria-pressed={name === language} onclick={() => choose(name)}
								>{languageNames[name]}</button
							>
						{/each}
					</div>
					<button class="quiet reset" type="button" onclick={reset}>Reset</button>
					{#if phase === 'idle'}
						<button
							class="run"
							type="button"
							title="Ctrl+Enter or ⌘+Enter"
							disabled={editorVersion === 0}
							onclick={run}>Run</button
						>
					{:else}
						<button class="run stop" type="button" onclick={() => runner.stop()}>Stop</button>
					{/if}
				</div>
				<div class="editor">
					{#key editorVersion}
						{#if editorVersion}
							<CodeEditor
								initial={draft.code}
								{language}
								onchange={(code) => {
									draft.code = code;
									save();
								}}
								onrun={run}
							/>
						{/if}
					{/key}
				</div>
			</section>

			<section class="panel output" aria-labelledby="output-title">
				<div class="output-head">
					<h2 id="output-title">Output</h2>
					<p class="verdict" class:all={allPassed} role="status">
						{#if phase === 'loading'}
							{language === 'python' ? 'Loading Python…' : 'Starting…'}
						{:else if phase === 'running'}
							Running…
						{:else if finished && total > 0 && (!error || checked.length)}
							{passed} of {total} tests passed
						{:else if finished && !error}
							Finished
						{/if}
					</p>
				</div>
				<!-- Focusable, so the keyboard can scroll it. -->
				<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
				<pre tabindex="0" aria-labelledby="output-title">{#each output as part, i (i)}<span
							class:err={part.stream === 'err'}>{part.text}</span
						>{/each}{#if error}<span class="err">{error}</span
						>{:else if finished && !output.length}<span class="hint">Nothing was printed.</span
						>{:else if !finished && phase === 'idle'}<span class="hint"
							>Run your code to see what it prints.</span
						>{/if}</pre>
			</section>
		</div>
	</div>
</main>

<style>
	main {
		max-width: 1400px;
		margin: 0 auto;
		padding: 1.25rem 1.5rem 0;
		color: #dbe4f5;
	}

	header {
		display: flex;
		align-items: baseline;
		gap: 1.25rem;
		margin-bottom: 1rem;
	}

	.back {
		color: #a9b8d6;
	}

	.back:hover,
	.links a:hover {
		color: #ffd98a;
	}

	h1 {
		font-size: 1.4rem;
		font-weight: 600;
		color: #f3f6fd;
	}

	h2 {
		font-weight: 600;
		color: #f3f6fd;
	}

	.columns {
		display: grid;
		grid-template-columns: minmax(300px, 2fr) 3fr;
		gap: 1rem;
		height: max(560px, calc(100vh - 12rem));
	}

	.side,
	.work {
		display: flex;
		flex-direction: column;
		gap: 1rem;
		min-width: 0;
		min-height: 0;
	}

	.side {
		overflow-y: auto;
	}

	.panel {
		border: 1px solid #22304f;
		border-radius: 10px;
		background: #0c1326;
		padding: 1rem;
	}

	.side .panel:last-child {
		flex: 1;
	}

	.description {
		margin-top: 0.5rem;
		white-space: pre-line;
		line-height: 1.6;
	}

	.hint {
		color: #a9b8d6;
		font-size: 0.875rem;
	}

	.tests {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
		margin: 0.75rem 0;
	}

	.test {
		padding: 0.75rem;
		border: 1px solid #22304f;
		border-radius: 8px;
		background: #101a32;
	}

	.test.pass {
		border-color: #b8985a;
	}

	.test.fail {
		border-color: #b35c66;
	}

	.fields {
		display: grid;
		grid-template-columns: 1fr 1fr auto;
		align-items: end;
		gap: 0.5rem;
	}

	label span,
	dt {
		display: block;
		margin-bottom: 0.2rem;
		color: #a9b8d6;
		font-size: 0.8rem;
	}

	input {
		width: 100%;
		padding: 0.4rem 0.55rem;
		border: 1px solid #34466f;
		border-radius: 6px;
		background: #080e1d;
		color: inherit;
		font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
		font-size: 0.85rem;
	}

	dl {
		display: grid;
		grid-template-columns: auto 1fr;
		gap: 0.25rem 0.75rem;
	}

	dd,
	code,
	pre {
		font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
		font-size: 0.85rem;
		overflow-wrap: anywhere;
		white-space: pre-wrap;
	}

	.outcome {
		margin-top: 0.6rem;
		color: #a9b8d6;
		font-size: 0.875rem;
	}

	.outcome code {
		color: #dbe4f5;
	}

	.outcome strong {
		margin-right: 0.4rem;
	}

	.pass strong,
	.verdict.all {
		color: #ffd98a;
	}

	.fail strong,
	.err {
		color: #ff9ca4;
	}

	button {
		border-radius: 6px;
		cursor: pointer;
		font-size: 0.9rem;
	}

	button:focus-visible,
	a:focus-visible,
	input:focus-visible,
	pre:focus-visible {
		outline: 2px solid #ffd98a;
		outline-offset: 2px;
	}

	.quiet {
		padding: 0.4rem 0.8rem;
		border: 1px solid #34466f;
		color: #dbe4f5;
	}

	.quiet:hover,
	.remove:hover {
		background: #1a2747;
	}

	.remove {
		width: 2rem;
		height: 2.1rem;
		color: #a9b8d6;
		font-size: 1.2rem;
	}

	.links {
		margin-top: 0.5rem;
		line-height: 1.9;
	}

	.links a {
		color: #a9c6ff;
	}

	.code {
		display: flex;
		flex: 3;
		flex-direction: column;
		min-height: 0;
		padding: 0;
		overflow: hidden;
	}

	.toolbar {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		padding: 0.6rem 0.75rem;
		border-bottom: 1px solid #22304f;
	}

	.languages {
		display: flex;
		gap: 0.25rem;
	}

	.languages button {
		padding: 0.4rem 0.8rem;
		color: #a9b8d6;
	}

	.languages button[aria-pressed='true'] {
		background: #22325a;
		color: #f3f6fd;
	}

	.reset {
		margin-left: auto;
	}

	.run {
		min-width: 5rem;
		padding: 0.45rem 1rem;
		background: #ffd98a;
		color: #1c1605;
		font-weight: 600;
	}

	.run:hover {
		background: #ffe5ad;
	}

	.run:disabled {
		opacity: 0.5;
	}

	.run.stop {
		background: #ff9ca4;
	}

	.editor {
		flex: 1;
		min-height: 0;
	}

	.output {
		display: flex;
		flex: 2;
		flex-direction: column;
		gap: 0.6rem;
		min-height: 0;
	}

	.output-head {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 1rem;
	}

	.verdict {
		color: #a9b8d6;
		font-weight: 600;
	}

	pre {
		flex: 1;
		min-height: 0;
		overflow: auto;
		line-height: 1.5;
	}

	@media (max-width: 800px) {
		main {
			padding: 1rem 0.75rem 0;
		}

		.columns {
			display: flex;
			flex-direction: column;
			height: auto;
		}

		.code {
			flex: none;
			height: 55vh;
			min-height: 320px;
		}

		.output {
			flex: none;
			min-height: 180px;
			max-height: 50vh;
		}
	}
</style>
