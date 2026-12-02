<!-- Ported from mickadesign/fluid-functionalism registry/default/dropdown-sub.tsx @ 1f716642 (SubmenuChevron) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { useSize } from '#lib/size-context/index.js';

	/** The trailing chevron on a submenu trigger row. It lights with the row,
	 *  like the leading icon. */
	let { lit }: { lit: boolean } = $props();

	const icons = useIcons();
	const ChevronRight = $derived(icons['chevron-right']);
	const sizeClasses = useSize();
</script>

<span aria-hidden="true" class="inline-grid shrink-0 rtl:-scale-x-100">
	<ChevronRight
		size={sizeClasses.icon}
		strokeWidth={lit ? 2 : 1.5}
		class={cn(
			'transition-[color,stroke-width] duration-80',
			lit ? 'text-foreground' : 'text-muted-foreground',
		)}
	/>
</span>
