<script lang="ts">
	// A dismissible banner whose parent re-renders it every `tickMs`, like a
	// page with a live clock: the banner gets a new prop on every tick.
	import { Banner, BannerTitle } from '#lib/components/ui/banner/index.js';

	let { tickMs }: { tickMs: number } = $props();
	let tick = $state(0);
	$effect(() => {
		const id = setInterval(() => (tick += 1), tickMs);
		return () => clearInterval(id);
	});
</script>

<Banner dismissible data-tick={tick}>
	<BannerTitle>Saved</BannerTitle>
</Banner>
