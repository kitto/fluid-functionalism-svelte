<!-- Ported from mickadesign/fluid-functionalism app/docs/typography/demos.tsx @ 033f95e7 (Specimen) -->
<script lang="ts">
	/** One side of a before/after: a framed specimen with its verdict under it,
	 *  as on the fluid hover page. */
	import type { Snippet } from 'svelte';
	import { cn } from '#lib/utils.js';
	import { useShape } from '#lib/shape-context/index.js';

	let {
		good,
		caption,
		class: className,
		children,
	}: {
		good: boolean;
		caption: string | Snippet;
		class?: string;
		children: Snippet;
	} = $props();

	const shape = useShape();
</script>

<div class="flex min-w-0 flex-col items-center gap-3">
	<div class={cn('w-full border border-border/60', shape.container, className)}>
		{@render children()}
	</div>
	<span
		class="flex items-center justify-center gap-2 text-center text-site-caption text-muted-foreground"
	>
		<span aria-hidden="true">{good ? '✅' : '❌'}</span>
		<span>
			{#if typeof caption === 'string'}{caption}{:else}{@render caption()}{/if}
		</span>
	</span>
</div>
