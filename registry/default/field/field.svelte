<!-- Ported from mickadesign/fluid-functionalism registry/default/field.tsx @ 033f95e7 (Field) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { useSize } from '#lib/size-context/index.js';
	import { linkDescriptions, orientationClasses, type FieldProps } from './field.js';

	let {
		class: className,
		orientation = 'vertical',
		ref = $bindable(null),
		children,
		...props
	}: FieldProps = $props();

	const sizeClasses = useSize();

	// After every render: a message that mounts or unmounts re-renders the
	// Field that holds it, so the link stays current.
	// Svelte: a child that mounts or unmounts doesn't re-render the Field, so a MutationObserver
	// over the field's subtree stands in for upstream's effect without dependencies.
	$effect(() => {
		const root = ref;
		if (!root) return;
		linkDescriptions(root);
		const observer = new MutationObserver(() => linkDescriptions(root));
		observer.observe(root, {
			childList: true,
			subtree: true,
			attributes: true,
			attributeFilter: ['id', 'aria-describedby', 'data-slot'],
		});
		return () => observer.disconnect();
	});

	// A group is only announced when it has a name; an unnamed group around
	// one label and one control would just add "group" to every field.
	const named = $derived(props['aria-label'] || props['aria-labelledby']);
</script>

<div
	bind:this={ref}
	role={named ? 'group' : undefined}
	data-slot="field"
	data-orientation={orientation}
	class={cn(
		'group/field flex w-full',
		orientationClasses[orientation],
		orientation === 'horizontal' && sizeClasses.gap,
		// Side by side once the group is wide enough: the same ladder gap.
		orientation === 'responsive' &&
			(sizeClasses.variant === 'compact' ? '@md/field-group:gap-1' : '@md/field-group:gap-2'),
		className,
	)}
	{...props}
>
	{@render children?.()}
</div>
