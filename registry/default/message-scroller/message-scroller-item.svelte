<!-- Ported from mickadesign/fluid-functionalism registry/default/message-scroller.tsx @ 033f95e7 (MessageScrollerItem) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { useScrollerContext, type MessageScrollerItemProps } from './message-scroller.svelte.js';

	let {
		anchor = false,
		class: className,
		children,
		ref = $bindable(null),
		...props
	}: MessageScrollerItemProps = $props();
	const { registerAnchor } = useScrollerContext('MessageScrollerItem');

	// Svelte: through a derived, so a parent passing a new row object with the same `anchor`
	// doesn't re-run the effect (and glide again), as React's deps compare the value.
	const isAnchor = $derived(anchor);
	$effect(() => {
		const row = ref;
		if (!isAnchor || !row) return;
		registerAnchor(row, true);
		return () => registerAnchor(row, false);
	});
</script>

<div bind:this={ref} class={cn('flex flex-col', className)} {...props}>
	{@render children()}
</div>
