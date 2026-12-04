<!-- Ported from gpbl/react-day-picker packages/react-day-picker/src/components/Root.tsx @ v10.0.2 (MIT, see ../index.ts) -->
<script lang="ts">
	import type { RootProps } from './props.js';

	let { rootRef = $bindable(null), children, ...rest }: RootProps = $props();
</script>

<div {...rest} bind:this={rootRef}>{@render children?.()}</div>
