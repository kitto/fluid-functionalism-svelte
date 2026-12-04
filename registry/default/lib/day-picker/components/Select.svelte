<!-- Ported from gpbl/react-day-picker packages/react-day-picker/src/components/Select.tsx @ v10.0.2 (MIT, see ../index.ts) -->
<script lang="ts">
	import type { SelectProps } from './props.js';

	let { children, ...rest }: SelectProps = $props();
</script>

<select {...rest}>{@render children?.()}</select>
