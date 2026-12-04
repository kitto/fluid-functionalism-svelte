<script lang="ts">
	import { Banner, BannerTitle } from '#lib/components/ui/banner/index.js';

	let open = $state(true);
</script>

<button type="button" onclick={() => (open = !open)}>Flip</button>
<Banner {open}>
	<BannerTitle>Saved</BannerTitle>
</Banner>
