<!-- Ported from gpbl/react-day-picker packages/react-day-picker/src/components/DropdownNav.tsx @ v10.0.2 (MIT, see ../index.ts) -->
<script lang="ts">
	import type { DropdownNavProps } from './props.js';

	let { children, ...rest }: DropdownNavProps = $props();
</script>

<div {...rest}>{@render children?.()}</div>
