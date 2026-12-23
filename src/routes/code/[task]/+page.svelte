<script lang="ts">
	import CodeWorkspace from '$lib/components/CodeWorkspace.svelte';

	let { data } = $props();
</script>

{#key data.task.slug}
	<CodeWorkspace task={data.task} />
{/key}
