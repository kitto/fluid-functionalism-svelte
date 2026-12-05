<!-- Ported from mickadesign/fluid-functionalism registry/base/combobox.tsx @ 6c7bfa59 (ComboboxInput) -->
<script lang="ts">
	import { Combobox as ComboboxPrimitive } from '@mattpilott/base-ui-svelte/combobox';
	import { cn } from '#lib/utils.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { useSize } from '#lib/size-context/index.js';
	import FieldControls from './field-controls.svelte';
	import { fieldVariants, useComboboxContext, type ComboboxInputProps } from './combobox.js';

	let {
		class: className,
		variant,
		icon: Icon,
		placeholder = 'Search…',
		error,
		clearable = false,
		size,
		ref = $bindable(null),
		...props
	}: ComboboxInputProps = $props();

	const shape = useShape();
	const sizeClasses = useSize(() => size);
	const compact = $derived(sizeClasses.variant === 'compact');
	const { anchorRef } = useComboboxContext();
</script>

<div class="flex flex-col gap-1">
	<!-- The group is the popup's anchor, so the list spans the whole
	     field (icon to chevron), not just the text input. -->
	<ComboboxPrimitive.InputGroup
		bind:ref={
			() => anchorRef.current, (node) => (anchorRef.current = node as HTMLDivElement | null)
		}
		class={cn(
			fieldVariants({ variant }),
			sizeClasses.control,
			sizeClasses.gap,
			compact ? 'px-2' : 'px-2.5',
			compact ? 'min-w-[128px]' : 'min-w-[160px]',
			shape.input,
			error && 'ring-destructive/50 hover:ring-destructive/50 focus-within:ring-destructive/50',
			className,
		)}
	>
		{#if Icon}
			<Icon
				size={sizeClasses.icon}
				strokeWidth={1.5}
				class="shrink-0 text-muted-foreground transition-[color,stroke-width] duration-80 group-focus-within:text-foreground group-focus-within:stroke-[2]"
			/>
		{/if}
		<ComboboxPrimitive.Input
			bind:ref
			{placeholder}
			aria-invalid={!!error || undefined}
			class={cn(
				'min-w-0 flex-1 rounded-none bg-transparent text-foreground placeholder:text-muted-foreground outline-none font-[inherit]',
				sizeClasses.field,
				// The caret is as tall as the line box (Chrome, Safari); the
				// ladder's leading keeps it in proportion to the field.
				compact ? 'leading-5' : 'leading-6',
			)}
			{...props as Record<string, unknown>}
		/>
		<FieldControls {clearable} {compact} iconSize={sizeClasses.icon} />
	</ComboboxPrimitive.InputGroup>
	{#if error}
		<span
			class="text-[length:var(--fs-caption,12px)] leading-[var(--lh-caption,16px)] text-destructive pl-3"
			>{error}</span
		>
	{/if}
</div>
