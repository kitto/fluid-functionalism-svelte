<!-- Ported from mickadesign/fluid-functionalism registry/default/data-table.tsx @ 6c7bfa59 (HandleMarker) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { useSize } from '#lib/size-context/index.js';
	import { useIcons } from '#lib/icon-context/index.js';

	/** The grip the row highlight carries, where a row's handle sits. */
	let { shown, top }: { shown: boolean; top: boolean } = $props();
	const size = useSize();
	const compact = $derived(size.variant === 'compact');
	const icons = useIcons();
	const Grip = $derived(icons['grip-vertical']);
</script>

<span
	aria-hidden="true"
	class={cn(
		'absolute left-1 flex w-4 items-center justify-center text-muted-foreground transition-opacity duration-80 group-data-own-grip/carry:opacity-0 [@media(hover:none)]:hidden',
		// As SelectMarker: the first line, or the row's middle.
		top ? (compact ? 'top-0 h-7' : 'top-0 h-9') : 'inset-y-0',
		!shown && 'opacity-0',
	)}
>
	<Grip size={compact ? 14 : 16} strokeWidth={1.5} />
</span>
