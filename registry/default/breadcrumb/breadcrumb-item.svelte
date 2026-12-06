<!-- Ported from mickadesign/fluid-functionalism registry/default/breadcrumb.tsx @ 033f95e7 (BreadcrumbItem) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import type { BreadcrumbItemProps } from './breadcrumb.svelte.js';

	let {
		class: className,
		children,
		ref = $bindable(null),
		...props
	}: BreadcrumbItemProps = $props();
</script>

<li
	bind:this={ref}
	data-slot="breadcrumb-item"
	class={cn(
		// Items keep their width; only the current page's item gives way, so
		// a long page name truncates in place on one row.
		'inline-flex min-w-0 shrink-0 items-center has-[[data-slot=breadcrumb-page]]:shrink',
		className,
	)}
	{...props}
>
	{@render children?.()}
</li>
