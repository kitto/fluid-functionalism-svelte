<!-- Ported from mickadesign/fluid-functionalism app/components/right-panel.tsx @ 033f95e7 (Credit) -->
<script lang="ts">
	/**
	 * "Created by" on the left, the author on the right as a ghost button (the
	 * avatar and the handle), opening their X profile like the GitHub button
	 * opens the repo. The label is inset like the group labels.
	 * Svelte: no avatar. Upstream's is the author's photo, which this port doesn't copy.
	 * Ours: a "Ported by" row under it, styled the same, opening the porter's GitHub profile.
	 * `class` goes on the stack of rows; `inset={false}` drops the rows' label inset.
	 */
	import { cn } from '#lib/utils.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { useShape } from '#lib/shape-context/index.js';

	let { class: className, inset = true }: { class?: string; inset?: boolean } = $props();
	const shapeCtx = useShape();

	const rows = [
		{ label: 'Created by', handle: '@micka_design', site: 'X', href: 'https://x.com/micka_design' },
		{
			label: 'Ported by',
			handle: '@mattpilott',
			site: 'GitHub',
			href: 'https://github.com/mattpilott',
		},
	];
</script>

<div class={cn('flex flex-col', className)}>
	{#each rows as row (row.label)}
		<div class={cn('flex min-h-8 items-center justify-between gap-2', inset && 'pl-2')}>
			<p class="text-site-body text-muted-foreground">{row.label}</p>
			<Button
				variant="ghost"
				size="sm"
				aria-label="{row.handle} on {row.site}"
				class={shapeCtx.button}
				onclick={() => window.open(row.href, '_blank', 'noopener,noreferrer')}
			>
				{row.handle}
			</Button>
		</div>
	{/each}
</div>
