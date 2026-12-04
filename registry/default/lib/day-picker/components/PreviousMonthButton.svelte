<!-- Ported from gpbl/react-day-picker packages/react-day-picker/src/components/PreviousMonthButton.tsx @ v10.0.2 (MIT, see ../index.ts) -->
<script lang="ts">
	import type { PreviousMonthButtonProps } from './props.js';

	let { children, ...rest }: PreviousMonthButtonProps = $props();
</script>

<button {...rest}>{@render children?.()}</button>
