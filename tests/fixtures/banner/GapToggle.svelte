<script lang="ts">
	import { untrack } from 'svelte';
	import { Banner, BannerTitle } from '#lib/components/ui/banner/index.js';

	let { initial, alone = false }: { initial: boolean; alone?: boolean } = $props();
	let open = $state(untrack(() => initial));
</script>

<button type="button" onclick={() => (open = true)}>Open</button>
<div style="display: flex; flex-direction: column; row-gap: 12px" data-testid="column">
	{#if !alone}<p>Above</p>{/if}
	<Banner {open}>
		<BannerTitle>Saved</BannerTitle>
	</Banner>
	{#if !alone}<p>Below</p>{/if}
</div>
