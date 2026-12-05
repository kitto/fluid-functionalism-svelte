<!-- Ported from mickadesign/fluid-functionalism registry/default/banner.tsx @ 033f95e7 (BannerTitle) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { useSize, typeClass } from '#lib/size-context/index.js';
	import type { BannerPartProps } from './banner.svelte.js';

	let {
		class: className,
		style,
		ref = $bindable(null),
		children,
		...props
	}: BannerPartProps<HTMLParagraphElement> = $props();

	const sizeClasses = useSize();
	const compact = $derived(sizeClasses.variant === 'compact');
</script>

<p
	bind:this={ref}
	data-slot="banner-title"
	class={cn(
		'col-start-2 row-start-1 min-w-0 text-foreground',
		typeClass('subtitle', compact ? 'compact' : 'default'),
		className,
	)}
	style="font-variation-settings: {fontWeights.semibold}{style ? `; ${style}` : ''}"
	{...props}
>
	{@render children?.()}
</p>
