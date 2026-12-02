<!-- Ported from mickadesign/fluid-functionalism registry/default/lib/elevated.tsx @ 6c7bfa59 -->
<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';
	import { cn } from '#lib/utils.js';
	import { SurfaceProvider, useSurface } from '#lib/surface-context/index.js';
	import { surfaceClasses } from '#lib/surface-classes.js';

	interface ElevatedProps extends HTMLAttributes<HTMLDivElement> {
		/**
		 * Steps above the current substrate.
		 *
		 * The component's own surface level becomes `min(substrate + offset, 8)`
		 * and is re-provided to descendants via SurfaceProvider, so further
		 * nesting walks up the ladder automatically.
		 *
		 * Conventional offsets:
		 *   2 — dropdown / popover / select menu
		 *   4 — dialog / modal
		 */
		offset: number;
		/**
		 * Override for the shadow level. Defaults to the computed surface level.
		 *
		 * Pass a fixed value when the component should keep a constant shadow
		 * weight regardless of how deeply it's nested — e.g. a dropdown always
		 * reads `shadow-surface-3` whether it opens on the page or inside a
		 * dialog, even though its background tracks the substrate.
		 */
		shadowLevel?: number;
		ref?: HTMLDivElement | null;
	}

	let {
		offset,
		shadowLevel,
		class: className,
		children,
		ref = $bindable(null),
		...props
	}: ElevatedProps = $props();

	const substrate = $derived.by(useSurface());
	const level = $derived(Math.min(substrate + offset, 8));
</script>

<SurfaceProvider value={level}>
	<div
		bind:this={ref}
		class={cn(surfaceClasses(level, shadowLevel ?? level), className)}
		{...props}
	>
		{@render children?.()}
	</div>
</SurfaceProvider>
