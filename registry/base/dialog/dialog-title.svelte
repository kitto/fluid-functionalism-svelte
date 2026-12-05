<!-- Ported from mickadesign/fluid-functionalism registry/base/dialog.tsx @ 033f95e7 (DialogTitle) -->
<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';
	import { Dialog as DialogPrimitive } from '@mattpilott/base-ui-svelte/dialog';
	import { fontWeights } from '#lib/font-weight.js';
	import { cn } from '#lib/utils.js';
	import { typeClass, useSizeVariant } from '#lib/size-context/index.js';

	let {
		class: className,
		children,
		ref = $bindable(null),
		...props
	}: Omit<HTMLAttributes<HTMLHeadingElement>, 'children'> & {
		children?: import('svelte').Snippet;
		ref?: HTMLHeadingElement | null;
	} = $props();

	// The title role of the type scale — see /docs/sizes.
	const variant = $derived.by(useSizeVariant());
	const compact = $derived(variant === 'compact');
</script>

<DialogPrimitive.Title
	bind:ref
	class={cn(typeClass('title', compact ? 'compact' : 'default'), 'text-foreground', className)}
	style="font-variation-settings: {fontWeights.semibold}"
	{children}
	{...props as Record<string, unknown>}
/>
