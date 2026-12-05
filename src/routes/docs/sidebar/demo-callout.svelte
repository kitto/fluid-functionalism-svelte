<!-- Ported from mickadesign/fluid-functionalism app/docs/sidebar/page.tsx @ 033f95e7 (DemoCallout) -->
<script lang="ts">
	// The anchored callout — a Card on a surface one step above the rail.
	// Svelte: CardImage tells its Card it is there through context, so the media
	// needn't be a direct child (DIVERGENCES.md, card).
	import {
		Card,
		CardGroup,
		CardHeader,
		CardTitle,
		CardDescription,
		CardMedia,
		CardImage,
	} from '#lib/components/ui/card/index.js';
	import { useSurface } from '#lib/surface-context/index.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { surfaceClasses, surfaceHoverClasses } from '#lib/surface-classes.js';
	import { CARD_BANNER as BANNER } from '#lib/docs/card-art.js';
	import { AI_CALLOUT } from './example-data.js';

	let { variant }: { variant: 'banner' | 'inline' } = $props();

	const substrate = useSurface();
	const shape = useShape();
	const icons = useIcons();
	// Dismiss really removes the card; the demo brings it back a beat later so
	// the section keeps its subject.
	let dismissed = $state(false);
	function dismiss() {
		dismissed = true;
		setTimeout(() => (dismissed = false), 1600);
	}
	// Rests one step above the rail and rises another under the pointer, so the
	// card itself answers the hover rather than anything inside it.
	const level = $derived(Math.min(substrate() + 1, 8));
	const surface = $derived(
		`${shape.container} overflow-hidden transition-[background-color,box-shadow] duration-80 ${surfaceClasses(
			level,
			2,
		)} ${surfaceHoverClasses(level + 1, 3)} shadow-[var(--shadow-2-inset)] hover:shadow-[var(--shadow-3-inset)]`,
	);
</script>

{#snippet card()}
	<Card
		size="compact"
		dismissible
		onDismiss={dismiss}
		href="/docs/sidebar"
		label={`${AI_CALLOUT.title} — ${AI_CALLOUT.media}`}
		class={`${surface}${variant === 'inline' ? ' min-h-0 pl-2.5' : ''}`}
	>
		{#if variant === 'banner'}
			<CardImage src={BANNER} class="aspect-[2/1] max-h-28" />
		{:else}
			<CardMedia icon={icons.brain} size={18} />
		{/if}
		<!-- The dismiss clearance is hover-only (Card pads the header while the
		     ✕ is revealed), so the resting title keeps the full row. -->
		<CardHeader class={variant === 'banner' ? 'gap-0 pt-3' : 'gap-[2px] py-3'}>
			<CardTitle class="truncate">{AI_CALLOUT.title}</CardTitle>
			<CardDescription
				class="truncate text-[length:var(--fs-caption,12px)] leading-[var(--lh-caption,16px)]"
			>
				{variant === 'banner' ? AI_CALLOUT.media : AI_CALLOUT.icon}
			</CardDescription>
		</CardHeader>
	</Card>
{/snippet}

{#if !dismissed}
	{#if variant === 'inline'}
		<CardGroup orientation="inline" fluidHover={false}>
			{@render card()}
		</CardGroup>
	{:else}
		{@render card()}
	{/if}
{/if}
