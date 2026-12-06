<!-- Ported from mickadesign/fluid-functionalism registry/default/context-menu.tsx @ 033f95e7 (ContextMenuContent) -->
<script lang="ts">
	/** The menu: DropdownContent, opening down and to the right of the
	 *  pointer (flipping at the window's edges). */
	import { DropdownContent } from '#lib/components/ui/dropdown/index.js';
	import type { ContextMenuContentProps } from './context-menu.svelte.js';

	let { sideOffset = 2, ...props }: ContextMenuContentProps = $props();
</script>

<DropdownContent side="bottom" align="start" {sideOffset} {...props} />
