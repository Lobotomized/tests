<script lang="ts">
	import { sandbox, tasks } from '$lib/code/tasks';
	import CodeWorkspace from '$lib/components/CodeWorkspace.svelte';
</script>

<CodeWorkspace task={sandbox} links={tasks} editableTests />
