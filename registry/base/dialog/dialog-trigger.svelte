<!-- Ported from mickadesign/fluid-functionalism registry/base/dialog.tsx @ d26eb157 (DialogTrigger) -->
<script lang="ts">
	import { Dialog as DialogPrimitive } from '@mattpilott/base-ui-svelte/dialog';
	import type { DialogSlotProps } from './dialog.js';

	let { render, children, ref = $bindable(null), ...props }: DialogSlotProps = $props();
</script>

<!-- Svelte: the props are plain button attributes, a subset of the primitive's. -->
<DialogPrimitive.Trigger bind:ref {render} {children} {...props as Record<string, unknown>} />
