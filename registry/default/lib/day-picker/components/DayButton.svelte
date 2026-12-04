<!-- Ported from gpbl/react-day-picker packages/react-day-picker/src/components/DayButton.tsx @ v10.0.2 (MIT, see ../index.ts) -->
<script lang="ts">
	import type { DayButtonProps } from './props.js';

	let { day: _day, modifiers, children, ...buttonProps }: DayButtonProps = $props();
	let ref = $state<HTMLButtonElement | null>(null);

	// Svelte: React's effect depends on `modifiers.focused` alone; a derived boolean re-runs it only when that changes.
	const focused = $derived(modifiers.focused);
	$effect(() => {
		if (focused) ref?.focus();
	});
</script>

<button bind:this={ref} {...buttonProps}>{@render children?.()}</button>
