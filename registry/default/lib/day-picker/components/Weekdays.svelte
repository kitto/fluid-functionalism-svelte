<!-- Ported from gpbl/react-day-picker packages/react-day-picker/src/components/Weekdays.tsx @ v10.0.2 (MIT, see ../index.ts) -->
<script lang="ts">
	import type { WeekdaysProps } from './props.js';

	let { children, ...props }: WeekdaysProps = $props();
</script>

<thead aria-hidden="true">
	<tr {...props}>{@render children?.()}</tr>
</thead>
