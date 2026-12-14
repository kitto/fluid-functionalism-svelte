<!-- Ported from mickadesign/fluid-functionalism app/docs/surfaces/page.tsx @ d26eb157 (TokensDemo, SurfaceChip) -->
<script lang="ts">
	// Tokens — compact ladder + CSS code.
	import { cn } from '#lib/utils.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { surfaceClasses } from '#lib/surface-classes.js';
	import { ScrollArea } from '#lib/components/ui/scroll-area/index.js';
	import DarkPreview from './dark-preview.svelte';
	import { LEVELS, demoRadius } from './surfaces.js';
	import { TOKENS_CSS } from './code.js';

	const shape = useShape();
	const swatchPanel = $derived(demoRadius(shape.variant).swatchPanel);
</script>

{#snippet chip(level: number)}
	<div class="flex flex-col items-center gap-2 shrink-0">
		<div class={cn('w-14 h-14', shape.container, surfaceClasses(level))} aria-hidden="true"></div>
		<span class="text-[11px] leading-3.5 text-muted-foreground font-mono">{level}</span>
	</div>
{/snippet}

{#snippet ladder(mode: 'dark' | 'light', label: string)}
	<div class="{mode} flex flex-col gap-2">
		<span
			class="text-[11px] leading-3.5 text-muted-foreground"
			style:font-variation-settings={fontWeights.semibold}
		>
			{label}
		</span>
		<ScrollArea
			orientation="horizontal"
			viewportClassName="scroll-fade-x"
			class="bg-background"
			style="border-radius: {swatchPanel.borderRadius}px"
		>
			<div class="flex gap-3 p-4 w-max">
				{#each LEVELS as n (n)}{@render chip(n)}{/each}
			</div>
		</ScrollArea>
	</div>
{/snippet}

<DarkPreview code={TOKENS_CSS} padding="compact">
	<div class="flex flex-col gap-4 w-full">
		{@render ladder('dark', 'Dark')}
		{@render ladder('light', 'Light')}
	</div>
</DarkPreview>
