<!-- Ported from gpbl/react-day-picker packages/react-day-picker/src/components/Option.tsx @ v10.0.2 (MIT, see ../index.ts) -->
<script lang="ts">
	import type { OptionProps } from './props.js';

	let { children, ...rest }: OptionProps = $props();
</script>

<option {...rest}>{@render children?.()}</option>
