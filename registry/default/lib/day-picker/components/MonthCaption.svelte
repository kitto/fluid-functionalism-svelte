<!-- Ported from gpbl/react-day-picker packages/react-day-picker/src/components/MonthCaption.tsx @ v10.0.2 (MIT, see ../index.ts) -->
<script lang="ts">
	import type { MonthCaptionProps } from './props.js';

	let {
		calendarMonth: _calendarMonth,
		displayIndex: _displayIndex,
		children,
		...rest
	}: MonthCaptionProps = $props();
</script>

<div {...rest}>{@render children?.()}</div>
