<!-- Ported from gpbl/react-day-picker packages/react-day-picker/src/components/Day.tsx @ v10.0.2 (MIT, see ../index.ts) -->
<script lang="ts">
	import type { DayProps } from './props.js';

	let { day: _day, modifiers: _modifiers, children, ...rest }: DayProps = $props();
</script>

<td {...rest}>{@render children?.()}</td>
