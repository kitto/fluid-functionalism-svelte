<!-- Ported from mickadesign/fluid-functionalism registry/default/lib/fluid-provider.tsx @ d26eb157 (FluidProvider) -->
<script lang="ts">
	// ---------------------------------------------------------------------------
	// One wrapper for the whole system. Put it near the root, once, and every
	// component follows the same four settings:
	//
	//   - motion: MotionConfig reducedMotion="user", so the OS "reduce motion"
	//     setting drops transform and layout animations. Fades stay, since they
	//     carry meaning.
	//   - shape: rounded, pill or sharp corners (ShapeProvider).
	//   - size: the 36px default step or the 28px compact one (SizeProvider).
	//   - icons: Lucide, unless you pass another set (icons-tabler,
	//     icons-phosphor, icons-hugeicons, icons-untitledui, icons-fluid) or
	//     your own map.
	// ---------------------------------------------------------------------------
	// Svelte: upstream's note on Next.js server components does not apply; an icon map can be passed
	// from any `+layout.svelte`.
	import { MotionConfig } from '#lib/motion/index.js';
	import { ShapeProvider } from '#lib/shape-context/index.js';
	import { SizeProvider } from '#lib/size-context/index.js';
	import { IconProvider } from '#lib/icon-context/index.js';
	import type { FluidProviderProps } from './fluid-provider.js';

	let { children, shape = 'rounded', size = 'default', icons }: FluidProviderProps = $props();
</script>

<MotionConfig reducedMotion="user">
	<ShapeProvider defaultShape={shape}>
		<SizeProvider defaultSize={size}>
			<IconProvider {icons}>{@render children()}</IconProvider>
		</SizeProvider>
	</ShapeProvider>
</MotionConfig>
