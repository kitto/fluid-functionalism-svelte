<!-- Ported from mickadesign/fluid-functionalism registry/default/banner.tsx @ 033f95e7 (BannerDescription) -->
<script lang="ts">
	// ── BannerDescription ────────────────────────────────────
	// Foreground, like the title: muted grey drops under 4.5:1 on the tinted
	// and neutral fills, and the title already stands apart by its weight.
	import { untrack } from 'svelte';
	import { cn } from '#lib/utils.js';
	import { useSize, typeClass } from '#lib/size-context/index.js';
	import { useBannerContext, type BannerPartProps } from './banner.svelte.js';

	let {
		class: className,
		ref = $bindable(null),
		children,
		...props
	}: BannerPartProps<HTMLParagraphElement> = $props();

	const sizeClasses = useSize();
	const compact = $derived(sizeClasses.variant === 'compact');
	// Svelte: tells the banner it has a description, for upstream's scan of its children.
	const remove = untrack(() => useBannerContext()?.registerDescription());
	$effect(() => () => remove?.());
</script>

<p
	bind:this={ref}
	data-slot="banner-description"
	class={cn(
		'col-start-2 row-start-2 mt-0.5 min-w-0 text-foreground',
		typeClass('subtitle', compact ? 'compact' : 'default'),
		className,
	)}
	{...props}
>
	{@render children?.()}
</p>
