<!-- Ported from gpbl/react-day-picker packages/react-day-picker/src/components/Weekday.tsx @ v10.0.2 (MIT, see ../index.ts) -->
<script lang="ts">
	import type { WeekdayProps } from './props.js';

	let { children, ...rest }: WeekdayProps = $props();
</script>

<th {...rest}>{@render children?.()}</th>
