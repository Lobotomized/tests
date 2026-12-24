<script lang="ts">
	import { indentWithTab } from '@codemirror/commands';
	import { javascript } from '@codemirror/lang-javascript';
	import { python } from '@codemirror/lang-python';
	import { HighlightStyle, indentUnit, syntaxHighlighting } from '@codemirror/language';
	import { EditorState, Prec } from '@codemirror/state';
	import { EditorView, keymap } from '@codemirror/view';
	import { tags } from '@lezer/highlight';
	import { basicSetup } from 'codemirror';
	import type { Language } from '$lib/code/types';

	type Props = {
		/** Only read when the editor opens. */
		initial: string;
		language: Language;
		onchange: (code: string) => void;
		onrun: () => void;
	};
	let { initial, language, onchange, onrun }: Props = $props();

	const theme = EditorView.theme(
		{
			'&': { height: '100%', color: '#dbe4f5', backgroundColor: 'transparent', fontSize: '14px' },
			'&.cm-focused': { outline: 'none' },
			'.cm-scroller': {
				fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
				lineHeight: '1.6'
			},
			'.cm-content': { caretColor: '#ffd98a', padding: '12px 0' },
			'.cm-cursor, .cm-dropCursor': { borderLeftColor: '#ffd98a' },
			'.cm-gutters': { backgroundColor: 'transparent', color: '#7284a8', border: 'none' },
			'.cm-activeLine, .cm-activeLineGutter': { backgroundColor: 'rgba(140, 170, 230, 0.07)' },
			'&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground':
				{ backgroundColor: '#2b4270' },
			'.cm-selectionMatch': { backgroundColor: 'rgba(140, 170, 230, 0.2)' },
			'&.cm-focused .cm-matchingBracket': {
				backgroundColor: 'rgba(255, 217, 138, 0.2)',
				color: 'inherit'
			},
			'.cm-tooltip, .cm-panels': {
				backgroundColor: '#15203b',
				color: '#dbe4f5',
				border: '1px solid #2c3c61'
			},
			'.cm-tooltip-autocomplete ul li[aria-selected]': { backgroundColor: '#2b4270' }
		},
		{ dark: true }
	);

	const colors = HighlightStyle.define([
		{ tag: [tags.keyword, tags.operatorKeyword, tags.modifier], color: '#c4a7f5' },
		{ tag: [tags.string, tags.special(tags.string), tags.regexp], color: '#a5dba0' },
		{ tag: [tags.number, tags.bool, tags.null, tags.atom], color: '#ffb68a' },
		{ tag: [tags.function(tags.variableName), tags.function(tags.propertyName)], color: '#8fc1ff' },
		{ tag: [tags.className, tags.typeName], color: '#ffd98a' },
		{ tag: tags.comment, color: '#8494b5', fontStyle: 'italic' },
		{ tag: tags.invalid, color: '#ff9c9c' }
	]);

	function editor(parent: HTMLElement) {
		const view = new EditorView({
			parent,
			state: EditorState.create({
				doc: initial,
				extensions: [
					Prec.highest(keymap.of([{ key: 'Mod-Enter', run: () => (onrun(), true) }])),
					basicSetup,
					keymap.of([indentWithTab]),
					indentUnit.of(language === 'python' ? '    ' : '\t'),
					EditorState.tabSize.of(4),
					language === 'python' ? python() : javascript(),
					theme,
					syntaxHighlighting(colors),
					EditorView.contentAttributes.of({ 'aria-label': 'Your code' }),
					EditorView.updateListener.of((update) => {
						if (update.docChanged) onchange(update.state.doc.toString());
					})
				]
			})
		});
		return { destroy: () => view.destroy() };
	}
</script>

<div class="editor" use:editor></div>

<style>
	.editor {
		height: 100%;
		min-height: 0;
	}
</style>
