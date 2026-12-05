<!-- Svelte-only: draws a parsed typeset sample (see parseSample in typeset-sample.ts). -->
<script lang="ts">
	import type { SampleNode } from './typeset-sample.js';
	import Self from './typeset-static.svelte';

	let { nodes }: { nodes: SampleNode[] } = $props();
</script>

{#each nodes as node, i (i)}
	{#if typeof node === 'string'}{node}{:else}<svelte:element this={node.tag} {...node.attrs}
			><Self nodes={node.children} /></svelte:element
		>{/if}
{/each}
