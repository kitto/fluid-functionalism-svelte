<!-- Ported from mickadesign/fluid-functionalism components/ui/fluid-hover-highlight.tsx @ 033f95e7 (FluidHoverHighlight) -->
<script lang="ts">
	// The site's copy of `#lib/components/ui/fluid-hover-highlight`: renders fluid
	// hover's highlight or standard hover's, as the Hover setting says. See
	// use-fluid-hover.svelte.ts.
	import * as Fluid from '../../../../../registry/default/fluid-hover-highlight/index.js';
	import * as Standard from '../../../../../registry/standard/fluid-hover-highlight/index.js';
	import { useHoverMode } from '../../../docs/hover-mode.svelte.js';

	let props: Fluid.FluidHoverHighlightProps = $props();
	const mode = useHoverMode();
</script>

{#if mode() === 'standard'}
	<Standard.FluidHoverHighlight {...props as Standard.FluidHoverHighlightProps} />
{:else}
	<Fluid.FluidHoverHighlight {...props} />
{/if}
