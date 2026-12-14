<!-- Ported from mickadesign/fluid-functionalism registry/default/card.tsx @ d26eb157 (CardFeature) -->
<script lang="ts">
	// ── CardFeature ──────────────────────────────────────────
	// FF addition: an icon + title + description row, for feature lists inside
	// CardContent.
	import { cn } from '#lib/utils.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { useSize, typeClass } from '#lib/size-context/index.js';
	import type { CardFeatureProps } from './card.svelte.js';

	let { icon: Icon, title, description }: CardFeatureProps = $props();

	const sizeClasses = useSize();
	const compact = $derived(sizeClasses.variant === 'compact');
</script>

<div data-slot="card-feature" class={cn('flex items-start', sizeClasses.gap)}>
	{#if Icon}
		<Icon size={sizeClasses.icon} strokeWidth={1.5} class="mt-0.5 shrink-0 text-muted-foreground" />
	{/if}
	<div class="flex flex-col gap-0.5 min-w-0">
		<span
			class={cn('text-foreground [text-box:trim-both_cap_alphabetic]', sizeClasses.text)}
			style:font-variation-settings={fontWeights.semibold}
		>
			{title}
		</span>
		{#if description}
			<span
				class={cn('text-muted-foreground', typeClass('caption', compact ? 'compact' : 'default'))}
			>
				{description}
			</span>
		{/if}
	</div>
</div>
