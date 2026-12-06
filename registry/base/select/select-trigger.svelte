<!-- Ported from mickadesign/fluid-functionalism registry/base/select.tsx @ 033f95e7 (SelectTrigger) -->
<script lang="ts">
	import { Select as SelectPrimitive } from '@mattpilott/base-ui-svelte/select';
	import { cn } from '#lib/utils.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { useSize } from '#lib/size-context/index.js';
	import { triggerVariants, useSelectCollector, type SelectTriggerProps } from './select.js';

	let {
		class: className,
		variant,
		icon: Icon,
		placeholder = 'Select…',
		error,
		size,
		ref = $bindable(null),
		...props
	}: SelectTriggerProps = $props();

	const shape = useShape();
	const sizeClasses = useSize(() => size);
	const compact = $derived(sizeClasses.variant === 'compact');

	// Svelte: nothing to draw in the Select's collecting pass (see SelectCollector in select.ts).
	const collecting = useSelectCollector() !== null;
</script>

{#if !collecting}
	<div class="flex flex-col gap-1">
		<SelectPrimitive.Trigger
			bind:ref
			aria-invalid={!!error || undefined}
			class={cn(
				triggerVariants({ variant }),
				sizeClasses.control,
				sizeClasses.text,
				sizeClasses.px,
				sizeClasses.gap,
				compact ? 'min-w-[128px]' : 'min-w-[160px]',
				shape.input,
				error && 'border-destructive/50 hover:border-destructive/50',
				className,
			)}
			{...props as Record<string, unknown>}
		>
			<span class={cn('flex items-center min-w-0 flex-1', sizeClasses.gap)}>
				{#if Icon}
					<Icon
						size={sizeClasses.icon}
						strokeWidth={1.5}
						class="shrink-0 text-muted-foreground transition-[color,stroke-width] duration-80 group-hover:text-foreground group-hover:stroke-[2]"
					/>
				{/if}
				<!-- py-1/-my-1: truncate's overflow:hidden clips at the padding
			     box, and the trimmed box excludes ascenders/descenders — the
			     padding gives glyphs room while the negative margin keeps the
			     trimmed layout box. -->
				<SelectPrimitive.Value
					{placeholder}
					class="min-w-0 flex-1 text-left truncate [text-box:trim-both_cap_alphabetic] py-1 -my-1 data-[placeholder]:text-muted-foreground"
				/>
			</span>

			<svg
				width={sizeClasses.icon}
				height={sizeClasses.icon}
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width={2}
				stroke-linecap="round"
				stroke-linejoin="round"
				class="shrink-0 text-muted-foreground transition-colors duration-80 group-hover:text-foreground"
			>
				<path d="M6 9l6 6 6-6" />
			</svg>
		</SelectPrimitive.Trigger>
		{#if error}
			<span
				class="text-[length:var(--fs-caption,12px)] leading-[var(--lh-caption,16px)] text-destructive pl-3"
				>{error}</span
			>
		{/if}
	</div>
{/if}
