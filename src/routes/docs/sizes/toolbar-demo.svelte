<!-- Ported from mickadesign/fluid-functionalism app/docs/sizes/toolbar-demo.tsx @ 6c7bfa59 (ToolbarDemo) -->
<script lang="ts">
	// The toolbar demo: the same toolbar line at each step of the ladder.
	import ToolbarRow from './toolbar-row.svelte';
</script>

<div class="flex w-full flex-col gap-8">
	<ToolbarRow variant="default" />
	<ToolbarRow variant="compact" />
</div>
