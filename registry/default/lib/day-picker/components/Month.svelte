<!-- Ported from gpbl/react-day-picker packages/react-day-picker/src/components/Month.tsx @ v10.0.2 (MIT, see ../index.ts) -->
<script lang="ts">
	import type { MonthProps } from './props.js';

	let {
		calendarMonth: _calendarMonth,
		displayIndex: _displayIndex,
		children,
		...rest
	}: MonthProps = $props();
</script>

<div {...rest}>{@render children?.()}</div>
