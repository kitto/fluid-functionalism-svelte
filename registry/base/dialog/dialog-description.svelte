<!-- Ported from mickadesign/fluid-functionalism registry/base/dialog.tsx @ d26eb157 (DialogDescription) -->
<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';
	import { Dialog as DialogPrimitive } from '@mattpilott/base-ui-svelte/dialog';
	import { cn } from '#lib/utils.js';
	import { typeClass, useSizeVariant } from '#lib/size-context/index.js';

	let {
		class: className,
		children,
		ref = $bindable(null),
		...props
	}: Omit<HTMLAttributes<HTMLParagraphElement>, 'children'> & {
		children?: import('svelte').Snippet;
		ref?: HTMLParagraphElement | null;
	} = $props();

	const variant = $derived.by(useSizeVariant());
	const compact = $derived(variant === 'compact');
</script>

<DialogPrimitive.Description
	bind:ref
	class={cn(typeClass('body', compact ? 'compact' : 'default'), 'text-muted-foreground', className)}
	{children}
	{...props as Record<string, unknown>}
/>
