<!-- Ported from mickadesign/fluid-functionalism registry/default/badge.tsx @ d26eb157 (Badge) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { useSizeVariant } from '#lib/size-context/index.js';
	import {
		badgeColors,
		badgeVariants,
		legacySizeAliases,
		type BadgeProps,
		type BadgeSizeCanonical,
	} from './badge.js';

	let {
		class: className,
		variant = 'solid',
		size: sizeProp,
		color = 'gray',
		children,
		style,
		ref = $bindable(null),
		...props
	}: BadgeProps = $props();

	// Corner radius comes from the shape context (rounded, pill or sharp), so
	// badges follow the rest of the app instead of hard-coding a radius.
	const shape = useShape();
	// Resolve the size: explicit prop (legacy aliases mapped onto the
	// canonical ladder) > surrounding SizeProvider > default.
	const contextSize = useSizeVariant();
	const size: BadgeSizeCanonical = $derived(
		sizeProp
			? (legacySizeAliases[sizeProp] ?? (sizeProp as BadgeSizeCanonical))
			: contextSize() === 'compact'
				? 'compact'
				: 'default',
	);
	const colorValue = $derived(badgeColors[color]);
	const isSolid = $derived(variant === 'solid');
	const dotSize = $derived(size === 'compact' ? 6 : 7);

	// 15% of the hue mixed into the page background: a tint that sits at the
	// right depth in either theme, under plain foreground text. Gray skips
	// the mix and takes the theme's neutral fill (`--accent`), so a gray
	// badge matches the other neutral fills around it.
	// Svelte: a style string, for upstream's style object; the caller's `style` follows it.
	const colorStyle = $derived(
		isSolid
			? color === 'gray'
				? 'background-color: var(--accent); color: var(--foreground);'
				: `color: var(--foreground); background-color: color-mix(in srgb, ${colorValue} 15%, var(--background));`
			: '',
	);

	// The dot carries the full-strength hex. Gray uses the theme's muted text
	// color instead, so the neutral dot stays visible in both themes.
	const dotColor = $derived(color === 'gray' ? 'var(--muted-foreground)' : colorValue);
</script>

<span
	bind:this={ref}
	class={cn(badgeVariants({ variant, size }), shape.item, className)}
	style={[colorStyle, style].filter(Boolean).join(' ') || undefined}
	{...props}
>
	{#if !isSolid}
		<span
			class="shrink-0 rounded-full"
			style:width="{dotSize}px"
			style:height="{dotSize}px"
			style:background-color={dotColor}
		></span>
	{/if}
	<!-- text-box needs a block container. The badge root is a flex
	     container, so the label gets its own span. Height is fixed (h-*),
	     so trimming only recenters the letterforms. -->
	<!-- Clipped sideways only (overflow-x: clip keeps the trimmed
	     label's descenders, which hidden would cut), so a squeezed badge
	     ends in an ellipsis. -->
	<span class="min-w-0 overflow-x-clip text-ellipsis [text-box:trim-both_cap_alphabetic]"
		>{@render children?.()}</span
	>
</span>
