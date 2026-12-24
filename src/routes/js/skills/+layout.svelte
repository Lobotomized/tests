<script lang="ts">
	// James McNeill Whistler, "Nocturne in Black and Gold, the Falling Rocket", 1875,
	// Detroit Institute of Arts (46.309). Public domain. Image from Wikimedia Commons:
	// https://commons.wikimedia.org/wiki/File:Whistler-Nocturne_in_black_and_gold.jpg
	import nocturneSmall from '$lib/assets/nocturne-800.webp';
	import nocturneLarge from '$lib/assets/nocturne-1260.webp';

	let { children } = $props();
</script>

<svelte:head>
	<style>
		body {
			/* The painting covers the whole page, footer included. */
			position: relative;
			display: flow-root;
			background: #111e16;
		}
		/* The site footer is drawn for a white page. */
		.footer a {
			color: #d9d3bb !important;
		}
	</style>
</svelte:head>

<div class="painting" aria-hidden="true">
	<img
		src={nocturneLarge}
		srcset="{nocturneSmall} 800w, {nocturneLarge} 1260w"
		sizes="max(100vw, 700px)"
		alt=""
	/>
</div>

<div class="page">
	{@render children()}
</div>

<style>
	.painting {
		position: absolute;
		inset: 0;
		z-index: -1;
		overflow: hidden;
	}

	.painting img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: 50% 60%;
	}

	/* Darkens the painting where text sits on it. */
	.painting::after {
		content: '';
		position: absolute;
		inset: 0;
		background:
			linear-gradient(rgba(12, 21, 15, 0.7), transparent 24%),
			linear-gradient(transparent 74%, rgba(12, 21, 15, 0.88) 94%), rgba(12, 21, 15, 0.42);
	}

	.page {
		min-height: 100vh;
		color: #efe8d2;
	}
</style>
