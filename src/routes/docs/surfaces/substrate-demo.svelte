<!-- Ported from mickadesign/fluid-functionalism app/docs/surfaces/page.tsx @ 033f95e7 (SubstrateDemo, SwatchRow) -->
<script lang="ts">
	// Substrate context — page → popover → dialog.
	import { fontWeights } from '#lib/font-weight.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { SurfaceProvider } from '#lib/surface-context/index.js';
	import { Dropdown } from '#lib/components/ui/dropdown/index.js';
	import { MenuItem } from '#lib/components/ui/menu-item/index.js';
	import DarkPreview from './dark-preview.svelte';
	import { SURFACE_HEX_DARK, demoRadius } from './surfaces.js';
	import { SUBSTRATE_CODE } from './code.js';

	const shape = useShape();
	const menuPanel = $derived(demoRadius(shape.variant).menuPanel);
	const icons = useIcons();

	const items = $derived([
		{ icon: icons.star, label: 'Favorites' },
		{ icon: icons.clock, label: 'Recents' },
		{ icon: icons.lock, label: 'Private' },
	]);

	const scenarios = [
		{ substrate: 1, label: 'On the page' },
		{ substrate: 3, label: 'Inside a popover' },
		{ substrate: 5, label: 'Inside a dialog' },
	];
</script>

{#snippet swatchRow(label: string, hex: string)}
	<div class="flex items-center gap-2 text-[11px] leading-3.5 font-mono">
		<span
			aria-hidden="true"
			class="w-3 h-3 rounded-sm border border-border/40 shrink-0"
			style:background-color={hex}
		></span>
		<span class="text-muted-foreground">{label}</span>
		<span class="ml-auto text-foreground">{hex}</span>
	</div>
{/snippet}

<DarkPreview code={SUBSTRATE_CODE} padding="compact">
	<div class="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full">
		{#each scenarios as { substrate, label } (substrate)}
			{@const menuLevel = Math.min(substrate + 2, 8)}
			<div class="flex flex-col gap-3">
				<div
					class="dark flex flex-col gap-3 p-4 border border-border/40"
					style:border-radius="{menuPanel.borderRadius}px"
					style:background-color="var(--surface-{substrate})"
				>
					<span
						class="text-site-caption text-foreground"
						style:font-variation-settings={fontWeights.semibold}
					>
						{label}
					</span>
					<SurfaceProvider value={substrate}>
						<Dropdown class="w-full" checkedIndex={0}>
							{#each items as item, i (item.label)}
								<MenuItem index={i} icon={item.icon} label={item.label} checked={i === 0} />
							{/each}
						</Dropdown>
					</SurfaceProvider>
				</div>
				<div class="flex flex-col gap-1 px-1 pb-4">
					{@render swatchRow('BG', SURFACE_HEX_DARK[substrate])}
					{@render swatchRow('Menu', SURFACE_HEX_DARK[menuLevel])}
					<div class="flex items-center gap-2 text-[11px] leading-3.5 font-mono pt-1">
						<span class="text-muted-foreground">Hover</span>
						<span class="ml-auto text-foreground">+6%</span>
					</div>
					<div class="flex items-center gap-2 text-[11px] leading-3.5 font-mono">
						<span class="text-muted-foreground">Selected</span>
						<span class="ml-auto text-foreground">+10%</span>
					</div>
				</div>
			</div>
		{/each}
	</div>
</DarkPreview>
