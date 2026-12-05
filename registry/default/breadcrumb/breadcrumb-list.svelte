<!-- Ported from mickadesign/fluid-functionalism registry/default/breadcrumb.tsx @ 033f95e7 (BreadcrumbList) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { useSize } from '#lib/size-context/index.js';
	import type { BreadcrumbListProps } from './breadcrumb.svelte.js';

	let {
		class: className,
		children,
		ref = $bindable(null),
		...props
	}: BreadcrumbListProps = $props();
	const sizeClasses = useSize();
</script>

<ol
	bind:this={ref}
	data-slot="breadcrumb-list"
	class={cn(
		'flex min-w-0 flex-nowrap items-center text-muted-foreground',
		sizeClasses.text,
		className,
	)}
	{...props}
>
	{@render children?.()}
</ol>
