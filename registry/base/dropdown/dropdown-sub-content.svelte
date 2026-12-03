<!-- Ported from mickadesign/fluid-functionalism registry/base/dropdown.tsx @ 6c7bfa59 (DropdownSubContent) -->
<script lang="ts">
	import { useDirection } from '@mattpilott/base-ui-svelte/direction-provider';
	import {
		SUBMENU_ALIGN_OFFSET,
		SUBMENU_SIDE_OFFSET,
	} from '#lib/components/ui/dropdown-sub/index.js';
	import DropdownContent from './dropdown-content.svelte';
	import type { DropdownSubContentProps } from './dropdown.js';

	/** The submenu popup: DropdownContent beside its trigger row, the first row
	 *  level with the trigger. It opens toward the reading direction's end,
	 *  read from Base UI's DirectionProvider like Radix reads its own. The side
	 *  stays physical (not `inline-end`) so the popup's enter choreography,
	 *  keyed on `data-side`, still applies. */
	let {
		sideOffset = SUBMENU_SIDE_OFFSET,
		alignOffset = SUBMENU_ALIGN_OFFSET,
		ref = $bindable(null),
		...props
	}: DropdownSubContentProps = $props();

	// Svelte: the primitive's useDirection reads the provider once, at init.
	const direction = useDirection();
</script>

<DropdownContent
	bind:ref
	side={direction === 'rtl' ? 'left' : 'right'}
	align="start"
	{sideOffset}
	{alignOffset}
	{...props}
/>
