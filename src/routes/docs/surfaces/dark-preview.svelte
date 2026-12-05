<!-- Ported from mickadesign/fluid-functionalism app/docs/surfaces/page.tsx @ 6c7bfa59 (DarkPreview) -->
<script lang="ts">
	// DarkPreview — wraps ComponentPreview so the whole preview (chrome included)
	// renders in dark mode, regardless of the page theme. The painted bg-background
	// fills behind the (transparent) tab bar; the radius matches the active shape
	// so the dark fill doesn't poke past the preview's rounded corners.
	import type { ComponentProps } from 'svelte';
	import { cn } from '#lib/utils.js';
	import { useShape } from '#lib/shape-context/index.js';
	import ComponentPreview from '#lib/docs/component-preview.svelte';

	let props: ComponentProps<typeof ComponentPreview> = $props();
	const shape = useShape();
</script>

<div class={cn('dark bg-background', shape.container)}>
	<ComponentPreview {...props} />
</div>
