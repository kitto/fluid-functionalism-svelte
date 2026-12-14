<!-- Ported from mickadesign/fluid-functionalism app/components/right-panel.tsx @ d26eb157 (GitHubStarButton) -->
<script lang="ts">
	/** Standalone GitHub star-count button — rendered next to the "Make them yours" heading. */
	import { Button } from '#lib/components/ui/button/index.js';
	import { useShape } from '#lib/shape-context/index.js';
	import GitHubIcon from './github-icon.svelte';
	import { REPO_URL, formatStars, useGitHubStars } from './github-stars.js';

	const shapeCtx = useShape();
	const stars = useGitHubStars();
</script>

<Button
	variant="ghost"
	size="sm"
	leadingIcon={GitHubIcon}
	aria-label="View on GitHub"
	class={shapeCtx.button}
	onclick={() => window.open(REPO_URL, '_blank', 'noopener,noreferrer')}
>
	{#if stars() !== null}
		<span style:font-variant-numeric="tabular-nums">{formatStars(stars()!)}</span>
	{/if}
</Button>
