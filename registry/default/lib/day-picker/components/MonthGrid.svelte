<!-- Ported from gpbl/react-day-picker packages/react-day-picker/src/components/MonthGrid.tsx @ v10.0.2 (MIT, see ../index.ts) -->
<script lang="ts">
	import type { MonthGridProps } from './props.js';

	let { children, ...rest }: MonthGridProps = $props();
</script>

<table {...rest}>{@render children?.()}</table>
