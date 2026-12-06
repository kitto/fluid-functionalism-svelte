<!-- Ported from mickadesign/fluid-functionalism registry/default/table.tsx @ 033f95e7 (TableHeader) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import type { TableSectionProps } from './table.svelte.js';

	let { class: className, ref = $bindable(null), children, ...props }: TableSectionProps = $props();
</script>

<thead bind:this={ref} class={cn('', className)} {...props}>{@render children?.()}</thead>
