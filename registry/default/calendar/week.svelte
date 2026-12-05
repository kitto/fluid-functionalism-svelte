<!-- Ported from mickadesign/fluid-functionalism registry/default/calendar.tsx @ 033f95e7 (Week) -->
<script lang="ts">
	import type { WeekProps } from '#lib/day-picker/index.js';
	import { cn } from '#lib/utils.js';

	let { class: className, style, children }: WeekProps = $props();
</script>

<div role="row" class={cn('flex', className)} {style}>
	{@render children?.()}
</div>
