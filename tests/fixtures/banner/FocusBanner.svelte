<script lang="ts">
	import { Banner, BannerTitle } from '#lib/components/ui/banner/index.js';

	let { after = true }: { after?: boolean } = $props();
</script>

<div>
	<button type="button">Before</button>
	<Banner dismissible>
		<BannerTitle>Saved</BannerTitle>
	</Banner>
	{#if after}<button type="button">After</button>{/if}
</div>
