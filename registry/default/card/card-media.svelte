<!-- Ported from mickadesign/fluid-functionalism registry/default/card.tsx @ d26eb157 (CardMedia) -->
<script lang="ts">
	// ── CardMedia ────────────────────────────────────────────
	// FF addition: a leading icon or brand logo(s). Not part of shadcn's anatomy,
	// but the connective tissue most product cards need. A tuple renders a
	// connected logo pair (e.g. a trigger — target).
	import { cn } from '#lib/utils.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { useSize } from '#lib/size-context/index.js';
	import { useCardContext, type CardMediaProps } from './card.svelte.js';

	let {
		logo,
		logoAlt,
		icon: Icon,
		size = 22,
		accent = false,
		class: className,
	}: CardMediaProps = $props();

	const card = useCardContext();
	const tinted = $derived(accent && !card.hovers);
	const shape = useShape();
	const sizeClasses = useSize();
	const compact = $derived(sizeClasses.variant === 'compact');
	// Stacked: sits in the header grid; add an extra 8px so the gap below the
	// icon reads 12px (header gap-1 + mb-2). Inline: leading slot — the card owns
	// the left inset, so no extra padding here.
	const wrap = $derived(cn(card.orientation === 'inline' ? '' : 'mb-2', className));
	const logos = $derived(logo ? (Array.isArray(logo) ? logo : [logo]) : []);
</script>

{#if logo}
	<span data-slot="card-media" class={cn('inline-flex items-center gap-1.5 shrink-0', wrap)}>
		{#each logos as src, i (i)}
			<span class="inline-flex items-center gap-1.5">
				{#if i > 0}<span aria-hidden="true" class="w-2 h-px bg-border"></span>{/if}
				<img
					{src}
					alt={logoAlt ?? ''}
					width={size}
					height={size}
					class={cn(
						// Inset image edge: no layout change, theme-neutral ink.
						'object-contain outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10',
						shape.bg,
					)}
					style:width="{size}px"
					style:height="{size}px"
				/>
			</span>
		{/each}
	</span>
{:else if Icon}
	<!-- The icon sits in a 32×32 tinted tile so it reads as a media slot rather
	     than a bare glyph. The tile is an overlay tint (not a solid surface) so it
	     blends over whatever is behind it — the substrate or the hover highlight. -->
	<span
		data-slot="card-media"
		class={cn(
			'inline-flex items-center justify-center shrink-0 size-8',
			tinted ? 'bg-[color-mix(in_oklab,var(--fluid-accent,#6B97FF)_16%,transparent)]' : 'bg-hover',
			shape.bg,
			wrap,
		)}
	>
		<Icon
			size={compact ? 16 : 18}
			strokeWidth={1.5}
			class={tinted ? 'text-[color:var(--fluid-accent,#6B97FF)]' : 'text-muted-foreground'}
		/>
	</span>
{/if}
