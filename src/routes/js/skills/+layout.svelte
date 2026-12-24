<script lang="ts">
	let { children } = $props();

	// Fixed seed, so the server and the browser draw the same sky.
	function makeStars(count: number) {
		let seed = 7;
		const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
		return Array.from({ length: count }, () => ({
			x: (next() * 100).toFixed(2),
			y: (next() * 100).toFixed(2),
			size: (0.6 + next() ** 4 * 2).toFixed(2),
			opacity: (0.15 + next() * 0.6).toFixed(2)
		}));
	}
	const stars = makeStars(170);
</script>

<svelte:head>
	<style>
		body {
			background: #060a15;
		}
		/* The site footer is drawn for a white page. */
		.footer a {
			color: #a9b8d6 !important;
		}
	</style>
</svelte:head>

<div class="sky" aria-hidden="true">
	{#each stars as star, i (i)}
		<i
			style:left="{star.x}%"
			style:top="{star.y}%"
			style:width="{star.size}px"
			style:height="{star.size}px"
			style:opacity={star.opacity}
		></i>
	{/each}
</div>

<div class="page">
	{@render children()}
</div>

<style>
	.sky {
		position: fixed;
		inset: 0;
		z-index: -1;
		background:
			radial-gradient(60% 45% at 68% 30%, rgba(64, 92, 160, 0.38), transparent 70%),
			radial-gradient(50% 50% at 25% 70%, rgba(38, 104, 122, 0.3), transparent 70%),
			radial-gradient(35% 30% at 50% 50%, rgba(140, 120, 180, 0.16), transparent 70%), #060a15;
	}

	.sky i {
		position: absolute;
		border-radius: 50%;
		background: #dfe9ff;
	}

	.page {
		min-height: 100vh;
		color: #dbe4f5;
	}
</style>
