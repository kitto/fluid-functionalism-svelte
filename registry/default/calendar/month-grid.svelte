<!-- Ported from mickadesign/fluid-functionalism registry/default/calendar.tsx @ 033f95e7 (MonthGrid) -->
<script lang="ts">
	import type { MonthGridProps } from '#lib/day-picker/index.js';
	import { cn } from '#lib/utils.js';

	let { class: className, style, children, ...props }: MonthGridProps = $props();
</script>

<div
	data-slot="calendar-grid"
	class={cn('flex flex-col', className)}
	{style}
	{...props as Record<string, unknown>}
>
	{@render children?.()}
</div>
