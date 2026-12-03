<!-- Ours: the changelog sits in the docs shell, so its navigation stays. -->
<script lang="ts">
	import DocsShell from '#lib/docs/docs-shell.svelte';

	let { children } = $props();
</script>

<DocsShell>
	{@render children()}
</DocsShell>
