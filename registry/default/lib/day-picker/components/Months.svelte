<!-- Ported from gpbl/react-day-picker packages/react-day-picker/src/components/Months.tsx @ v10.0.2 (MIT, see ../index.ts) -->
<script lang="ts">
	import type { MonthsProps } from './props.js';

	let { children, ...rest }: MonthsProps = $props();
</script>

<div {...rest}>{@render children?.()}</div>
