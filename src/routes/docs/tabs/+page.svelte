<!-- Ported from mickadesign/fluid-functionalism app/docs/tabs/page.tsx @ 033f95e7 -->
<script lang="ts">
	// Svelte: the code samples are Svelte.
	import { useIcon } from '#lib/icon-context/index.js';
	import { Tabs, TabsItem, TabsPanel } from '#lib/components/ui/tabs/index.js';
	import ComponentPreview from '#lib/docs/component-preview.svelte';
	import PropsTable from '#lib/docs/props-table.svelte';
	import DocPage from '#lib/docs/doc-page.svelte';
	import DocSection from '#lib/docs/doc-section.svelte';
	import { tabProps, tabItemProps, tabPanelProps } from '#lib/docs/api/tabs.js';
	import { basicCode, iconsCode, activeLabelCode } from './code.js';

	const squareLibrary = useIcon('square-library');
	const clock = useIcon('clock');
	const star = useIcon('star');
	const users = useIcon('users');

	const tabs = $derived([
		{ icon: squareLibrary(), label: 'Teamspaces' },
		{ icon: clock(), label: 'Recents' },
		{ icon: star(), label: 'Favorites' },
		{ icon: users(), label: 'Shared' },
	]);
	const basicTabs = ['Teamspaces', 'Recents', 'Favorites', 'Shared'];
	let basicSelected = $state(0);
	let iconsSelected = $state(0);
	let activeLabelSelected = $state(0);
</script>

<DocPage title="Tabs" slug="tabs" description="Tab navigation with smooth pill animations.">
	<DocSection title="Basic">
		<ComponentPreview code={basicCode}>
			<div class="flex flex-col gap-4 w-full">
				<Tabs
					idPrefix="basic-demo"
					selectedIndex={basicSelected}
					onSelect={(i) => (basicSelected = i)}
				>
					{#each basicTabs as label, i (label)}
						<TabsItem index={i} {label} />
					{/each}
				</Tabs>
				{#each basicTabs as label, i (label)}
					<TabsPanel index={i} selectedIndex={basicSelected} idPrefix="basic-demo">
						<p class="text-site-body text-muted-foreground px-3">
							{label} content goes here.
						</p>
					</TabsPanel>
				{/each}
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="With Icons">
		<ComponentPreview code={iconsCode}>
			<div class="flex flex-col gap-4 w-full">
				<Tabs
					idPrefix="icons-demo"
					selectedIndex={iconsSelected}
					onSelect={(i) => (iconsSelected = i)}
				>
					{#each tabs as tab, i (tab.label)}
						<TabsItem index={i} icon={tab.icon} label={tab.label} />
					{/each}
				</Tabs>
				{#each tabs as tab, i (tab.label)}
					<TabsPanel index={i} selectedIndex={iconsSelected} idPrefix="icons-demo">
						<p class="text-site-body text-muted-foreground px-3">
							{tab.label} content goes here.
						</p>
					</TabsPanel>
				{/each}
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Active Label">
		<ComponentPreview code={activeLabelCode}>
			<div class="flex flex-col gap-4 w-full">
				<Tabs
					activeLabel
					idPrefix="active-label-demo"
					selectedIndex={activeLabelSelected}
					onSelect={(i) => (activeLabelSelected = i)}
				>
					{#each tabs as tab, i (tab.label)}
						<TabsItem index={i} icon={tab.icon} label={tab.label} />
					{/each}
				</Tabs>
				{#each tabs as tab, i (tab.label)}
					<TabsPanel index={i} selectedIndex={activeLabelSelected} idPrefix="active-label-demo">
						<p class="text-site-body text-muted-foreground px-3">
							{tab.label} content goes here.
						</p>
					</TabsPanel>
				{/each}
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="API Reference — Tabs">
		<PropsTable props={tabProps} />
	</DocSection>

	<DocSection title="API Reference — TabsItem">
		<PropsTable props={tabItemProps} />
	</DocSection>

	<DocSection title="API Reference — TabsPanel">
		<PropsTable props={tabPanelProps} />
	</DocSection>
</DocPage>
