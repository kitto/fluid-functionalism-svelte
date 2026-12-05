<!-- Ported from mickadesign/fluid-functionalism registry/base/combobox.tsx @ 6c7bfa59 (FieldControls) -->
<script lang="ts">
	import { Combobox as ComboboxPrimitive } from '@mattpilott/base-ui-svelte/combobox';
	import { cn } from '#lib/utils.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { useShape } from '#lib/shape-context/index.js';
	import {
		clearButtonClass,
		clearHitArea,
		fieldButtonClass,
		fieldButtonRadius,
	} from './combobox.js';

	/** The trailing clear ✕ and chevron, shared by both fields. */
	let {
		clearable,
		compact,
		iconSize,
	}: {
		clearable: boolean;
		compact: boolean;
		iconSize: number;
	} = $props();

	const icons = useIcons();
	const XIcon = $derived(icons.x);
	const shape = useShape();
</script>

{#if clearable}
	<!-- The primitive hides the button while there is nothing to clear; a
	     fixed slot keeps the field's width steady either way. -->
	<span class={cn('flex shrink-0 items-center justify-center', compact ? 'size-5' : 'size-6')}>
		<ComboboxPrimitive.Clear
			aria-label="Clear"
			class={cn(
				clearButtonClass,
				fieldButtonRadius[shape.variant],
				compact ? 'size-5' : 'size-6',
				clearHitArea(compact),
			)}
		>
			<XIcon size={iconSize} strokeWidth={1.5} />
		</ComboboxPrimitive.Clear>
	</span>
{/if}
<!-- Not a tab stop: the field itself opens on ArrowDown or typing. -->
<ComboboxPrimitive.Trigger
	aria-label="Open"
	tabindex={-1}
	class={cn(fieldButtonClass, compact ? 'size-5' : 'size-6')}
>
	<svg
		width={iconSize}
		height={iconSize}
		viewBox="0 0 24 24"
		fill="none"
		stroke="currentColor"
		stroke-width={2}
		stroke-linecap="round"
		stroke-linejoin="round"
		class="transition-colors duration-80"
	>
		<path d="M6 9l6 6 6-6" />
	</svg>
</ComboboxPrimitive.Trigger>
