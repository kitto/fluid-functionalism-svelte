<!-- Ported from gpbl/react-day-picker packages/react-day-picker/src/components/NextMonthButton.tsx @ v10.0.2 (MIT, see ../index.ts) -->
<script lang="ts">
	import type { NextMonthButtonProps } from './props.js';

	let { children, ...rest }: NextMonthButtonProps = $props();
</script>

<button {...rest}>{@render children?.()}</button>
