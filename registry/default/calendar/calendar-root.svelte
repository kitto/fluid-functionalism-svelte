<!-- Ported from mickadesign/fluid-functionalism registry/default/calendar.tsx @ 033f95e7 (Root) -->
<script lang="ts">
	import type { RootProps } from '#lib/day-picker/index.js';

	let { rootRef: _rootRef, children, ...props }: RootProps = $props();
</script>

<div data-slot="calendar" {...props}>{@render children?.()}</div>
