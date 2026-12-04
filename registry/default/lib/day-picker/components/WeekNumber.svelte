<!-- Ported from gpbl/react-day-picker packages/react-day-picker/src/components/WeekNumber.tsx @ v10.0.2 (MIT, see ../index.ts) -->
<script lang="ts">
	import type { WeekNumberProps } from './props.js';

	let { week: _week, children, ...rest }: WeekNumberProps = $props();
</script>

<th {...rest}>{@render children?.()}</th>
