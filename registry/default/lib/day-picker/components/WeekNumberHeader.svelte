<!-- Ported from gpbl/react-day-picker packages/react-day-picker/src/components/WeekNumberHeader.tsx @ v10.0.2 (MIT, see ../index.ts) -->
<script lang="ts">
	import type { WeekNumberHeaderProps } from './props.js';

	let { children, ...rest }: WeekNumberHeaderProps = $props();
</script>

<th {...rest}>{@render children?.()}</th>
