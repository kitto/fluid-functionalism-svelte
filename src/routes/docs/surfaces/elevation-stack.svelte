<!-- Ported from mickadesign/fluid-functionalism app/docs/surfaces/page.tsx @ 6c7bfa59 (buildStack) -->
<script lang="ts">
	// Nested stack from surface-{low} (base) up to surface-{high}, each layer
	// lifting +1 off the one it sits in via the real Elevated primitive.
	import { cn } from '#lib/utils.js';
	import { SurfaceProvider } from '#lib/surface-context/index.js';
	import { surfaceClasses } from '#lib/surface-classes.js';
	import StackLayer from './stack-layer.svelte';

	let {
		low,
		high,
		panel,
		hovered = null,
	}: { low: number; high: number; panel: string; hovered?: number | null } = $props();

	// Each surface's label is hidden until you hover *that* surface: the
	// innermost surface under the pointer, tracked by the demo. Not a CSS
	// `:has(:hover)` rule, which made Chrome restyle every page of the site on
	// each DOM insertion (each menu opening).
	const boxClass = $derived(cn(panel, 'relative p-6 flex items-center justify-center'));
	const labelClass = $derived((lvl: number) =>
		cn(
			'absolute top-2 left-2.5 text-site-caption text-muted-foreground transition-opacity duration-150',
			hovered === lvl ? 'opacity-100' : 'opacity-0',
		),
	);
</script>

<SurfaceProvider value={low}>
	<div data-surface={low} class={cn(boxClass, surfaceClasses(low), high <= low && 'size-24')}>
		<span class={labelClass(low)}>surface-{low}</span>
		{#if high > low}
			<StackLayer level={low + 1} {high} {boxClass} {labelClass} />
		{/if}
	</div>
</SurfaceProvider>
