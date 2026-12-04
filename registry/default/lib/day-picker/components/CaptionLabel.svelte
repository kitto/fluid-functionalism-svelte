<!-- Ported from gpbl/react-day-picker packages/react-day-picker/src/components/CaptionLabel.tsx @ v10.0.2 (MIT, see ../index.ts) -->
<script lang="ts">
	import type { CaptionLabelProps } from './props.js';

	let { children, ...rest }: CaptionLabelProps = $props();
</script>

<span {...rest}>{@render children?.()}</span>
