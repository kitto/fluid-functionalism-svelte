<!-- Ported from gpbl/react-day-picker packages/react-day-picker/src/components/Week.tsx @ v10.0.2 (MIT, see ../index.ts) -->
<script lang="ts">
	import type { WeekProps } from './props.js';

	let { week: _week, children, ...rest }: WeekProps = $props();
</script>

<tr {...rest}>{@render children?.()}</tr>
