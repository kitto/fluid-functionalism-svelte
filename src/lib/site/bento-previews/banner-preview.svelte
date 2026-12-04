<!-- Ported from mickadesign/fluid-functionalism app/components/bento-previews.tsx @ 6c7bfa59 (BannerPreview) -->
<script lang="ts">
	import {
		Banner,
		BannerTitle,
		BannerDescription,
		BannerActions,
		BannerAction,
	} from '#lib/components/ui/banner/index.js';

	// Dismissing collapses it; it comes back a beat later so the tile never
	// sits empty.
	let open = $state(true);
	$effect(() => {
		if (open) return;
		const id = setTimeout(() => (open = true), 1200);
		return () => clearTimeout(id);
	});
</script>

<div class="w-full max-w-[440px]">
	<Banner status="info" dismissible {open} onDismiss={() => (open = false)}>
		<BannerTitle>The registry has new components</BannerTitle>
		<BannerDescription>Run the install command again to pull the latest versions.</BannerDescription
		>
		<BannerActions>
			<BannerAction variant="primary">Copy command</BannerAction>
			<BannerAction variant="ghost">Later</BannerAction>
		</BannerActions>
	</Banner>
</div>
