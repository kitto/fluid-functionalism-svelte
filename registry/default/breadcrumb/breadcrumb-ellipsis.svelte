<!-- Ported from mickadesign/fluid-functionalism registry/default/breadcrumb.tsx @ d26eb157 (BreadcrumbEllipsis) -->
<script lang="ts">
	// The collapsed middle of a long trail. Put it in a BreadcrumbButton to open
	// the hidden steps in a Dropdown or reveal them in place. The button is
	// named "Show hidden steps" unless you pass an aria-label, ideally with the
	// count ("Show 3 hidden steps").
	import { cn } from '#lib/utils.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { useSize } from '#lib/size-context/index.js';
	import type { BreadcrumbEllipsisProps } from './breadcrumb.svelte.js';

	let { class: className, ref = $bindable(null), ...props }: BreadcrumbEllipsisProps = $props();
	const icons = useIcons();
	const sizeClasses = useSize();
	const More = $derived(icons['more-horizontal']);
</script>

<span
	bind:this={ref}
	role="presentation"
	data-slot="breadcrumb-ellipsis"
	class={cn('inline-flex items-center justify-center', className)}
	{...props}
>
	<More size={sizeClasses.icon} />
	<span class="sr-only">More</span>
</span>
