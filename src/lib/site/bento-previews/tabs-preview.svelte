<!-- Ported from mickadesign/fluid-functionalism app/components/bento-previews.tsx @ 033f95e7 (TabsPreview) -->
<script lang="ts">
	import { Tabs, TabsItem } from '#lib/components/ui/tabs/index.js';
	import { useIcon } from '#lib/icon-context/index.js';

	const home = useIcon('home');
	const messageCircle = useIcon('message-circle');
	const inbox = useIcon('inbox');
	let tab = $state(0);
	const items = $derived([
		{ icon: home(), label: 'Home' },
		{ icon: messageCircle(), label: 'Chat' },
		{ icon: inbox(), label: 'Inbox' },
	]);
</script>

<div class="w-fit mx-auto">
	<Tabs
		idPrefix="bento-tabs"
		selectedIndex={tab}
		onSelect={(i: number) => (tab = i)}
		activeLabel
		aria-label="Navigation"
	>
		{#each items as item, i (item.label)}
			<TabsItem index={i} icon={item.icon} label={item.label} />
		{/each}
	</Tabs>
</div>
