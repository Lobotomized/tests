<script lang="ts">
	import { resolve } from '$app/paths';
	import jsIcon from '$lib/assets/jsIcon.png';
</script>
<div class="links-container">
	<h2 class="links-title">Test your knowledge</h2>
	<ul class="links-list">
		<li class="link-item">
			<a data-sveltekit-preload-data="tap" class="link-card" href={resolve('/js')}>
				<img class="link-icon" src={jsIcon} alt="JS" style="width: 2rem; height: 2rem;" />
				<span class="link-text">Javascript</span>
			</a>
		</li>
		<li class="link-item">
			<a data-sveltekit-preload-data="tap" class="link-card" href={resolve('/js/skills')}>
				<span class="link-icon skill-icon">✦</span>
				<span class="link-text">Javascript skill tree</span>
			</a>
		</li>
		<li class="link-item">
			<a data-sveltekit-preload-data="tap" class="link-card" href={resolve('/code')}>
				<span class="link-icon skill-icon code-icon">&lt;/&gt;</span>
				<span class="link-text">Code editor</span>
			</a>
		</li>
	</ul>
</div>




<style>

	.links-container {
		max-width: 600px;
		margin: 2rem auto;
		padding: 2rem;
		background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
		border-radius: 16px;
		box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1);
	}

	.links-title {
		text-align: center;
		color: #2d3748;
		font-size: 1.75rem;
		margin-bottom: 1.5rem;
		font-weight: 600;
	}

	.links-list {
		list-style: none;
		padding: 0;
		margin: 0;
		display: flex;
		flex-direction: column;
		gap: 1rem;
	}

	.link-item {
		margin: 0;
	}

	.link-card {
		display: flex;
		align-items: center;
		gap: 1rem;
		padding: 1.25rem 1.5rem;
		background: white;
		border-radius: 12px;
		text-decoration: none;
		color: #2d3748;
		transition: all 0.3s ease;
		box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05);
	}

	.link-card:hover {
		transform: translateY(-2px);
		box-shadow: 0 8px 16px rgba(0, 0, 0, 0.1);
		background: #f8fafc;
	}

	.link-icon {
		font-size: 1.5rem;
		flex-shrink: 0;
	}

	.skill-icon {
		display: grid;
		place-items: center;
		width: 2rem;
		height: 2rem;
		border-radius: 4px;
		background: #0b1226;
		color: #ffd98a;
		font-size: 1.1rem;
	}

	.code-icon {
		font-size: 0.75rem;
		font-weight: 700;
	}

	.link-text {
		font-size: 1.125rem;
		font-weight: 500;
	}


</style>
