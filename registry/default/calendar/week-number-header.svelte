<!-- Ported from mickadesign/fluid-functionalism registry/default/calendar.tsx @ 033f95e7 (WeekNumberHeader) -->
<script lang="ts">
	import type { WeekNumberHeaderProps } from '#lib/day-picker/index.js';
	import { cn } from '#lib/utils.js';

	let { class: className, style, ...props }: WeekNumberHeaderProps = $props();
</script>

<div
	role="columnheader"
	aria-label={props['aria-label']}
	class={cn('w-[calc(var(--cell-size)*0.75)] shrink-0', className)}
	{style}
></div>
