<!-- Ported from mickadesign/fluid-functionalism app/components/sidebar.tsx @ 6c7bfa59 (NewDot) -->
<script lang="ts">
	/** The New dot, in the accent (the changelog's New color): on every page
	 *  added since NEW_SINCE (recentNew in lib/changelog/load.server.ts). */
	import { KIND_DOT } from '#lib/changelog/kind-style.js';
</script>

<!-- Rendered as a flex sibling of the weight-animated label (the row's gap
     provides the spacing), matching the old NavItem dot's visual position. -->
<span class="inline-block size-1.5 shrink-0 rounded-full {KIND_DOT.new}">
	<span class="sr-only">New</span>
</span>
