<!-- Ported from mickadesign/fluid-functionalism registry/default/table.tsx @ 6c7bfa59 (TableBody) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import type { TableSectionProps } from './table.svelte.js';

	let { class: className, ref = $bindable(null), children, ...props }: TableSectionProps = $props();
</script>

<tbody bind:this={ref} class={cn('', className)} {...props}>{@render children?.()}</tbody>
