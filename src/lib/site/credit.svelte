<!-- Ported from mickadesign/fluid-functionalism app/components/right-panel.tsx @ 6c7bfa59 (Credit) -->
<script lang="ts">
	/**
	 * "Created by" on the left, the author on the right as a ghost button (the
	 * avatar and the handle), opening their X profile like the GitHub button
	 * opens the repo. The label is inset like the group labels.
	 * Svelte: no avatar. Upstream's is the author's photo, which this port doesn't copy.
	 */
	import { cn } from '#lib/utils.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { useShape } from '#lib/shape-context/index.js';

	let { class: className }: { class?: string } = $props();
	const shapeCtx = useShape();
</script>

<div class={cn('flex items-center justify-between gap-2 pl-2', className)}>
	<p class="text-site-body text-muted-foreground">Created by</p>
	<Button
		variant="ghost"
		size="sm"
		aria-label="@micka_design on X"
		class={shapeCtx.button}
		onclick={() => window.open('https://x.com/micka_design', '_blank', 'noopener,noreferrer')}
	>
		@micka_design
	</Button>
</div>
