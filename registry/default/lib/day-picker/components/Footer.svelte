<!-- Ported from gpbl/react-day-picker packages/react-day-picker/src/components/Footer.tsx @ v10.0.2 (MIT, see ../index.ts) -->
<script lang="ts">
	import type { FooterProps } from './props.js';

	let { children, ...rest }: FooterProps = $props();
</script>

<div {...rest}>{@render children?.()}</div>
