<!-- Ported from mickadesign/fluid-functionalism registry/default/banner.tsx @ d26eb157 (BannerActions) -->
<script lang="ts">
	// ── BannerActions ────────────────────────────────────────
	// Trailing on the title row by default (pulled into the padding so a 28px
	// button doesn't grow a one-line banner). Under the text, aligned with the
	// title and 8px below it (6px compact), when the banner has a description or
	// is narrower than 24rem. Each BannerAction places itself by variant, so the
	// order flips with the layout (see BANNER_ACTION_ORDER).
	import { cn } from '#lib/utils.js';
	import { useSize } from '#lib/size-context/index.js';
	import type { BannerPartProps } from './banner.svelte.js';

	let { class: className, ref = $bindable(null), children, ...props }: BannerPartProps = $props();

	const sizeClasses = useSize();
	const compact = $derived(sizeClasses.variant === 'compact');
</script>

<div
	bind:this={ref}
	data-slot="banner-actions"
	class={cn(
		'col-start-3 row-start-1 flex flex-wrap items-center gap-2',
		compact ? '-my-[5px] ml-2.5' : '-my-1 ml-3',
		// With a description
		'group-data-described/banner:col-start-2 group-data-described/banner:row-start-3 group-data-described/banner:my-0 group-data-described/banner:ml-0',
		compact ? 'group-data-described/banner:mt-1.5' : 'group-data-described/banner:mt-2',
		// Narrow banner
		'@max-sm/banner:col-start-2 @max-sm/banner:row-start-3 @max-sm/banner:my-0 @max-sm/banner:ml-0',
		compact ? '@max-sm/banner:mt-1.5' : '@max-sm/banner:mt-2',
		className,
	)}
	{...props}
>
	{@render children?.()}
</div>
