<!-- Ported from gpbl/react-day-picker packages/react-day-picker/src/components/Weeks.tsx @ v10.0.2 (MIT, see ../index.ts) -->
<script lang="ts">
	import type { WeeksProps } from './props.js';

	let { children, ...rest }: WeeksProps = $props();
</script>

<tbody {...rest}>{@render children?.()}</tbody>
