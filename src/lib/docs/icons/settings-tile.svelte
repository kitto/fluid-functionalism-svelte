<!-- Ported from mickadesign/fluid-functionalism lib/docs/icons/sections.tsx @ d26eb157 (SettingsTile) -->
<script lang="ts" module>
	// ── Settings rows ────────────────────────────────────────────

	const TOGGLES: [string, string][] = [
		['bell', 'Snap to pixels'],
		['lock', 'Lock aspect ratio'],
		['eye', 'Show keylines'],
		['moon', 'Preview on dark'],
	];

	const LINKS: [string, string][] = [
		['user', 'Libraries'],
		['globe', 'Export formats'],
		['keyboard', 'Shortcuts'],
		['credit-card', 'Licenses'],
	];
</script>

<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { Switch } from '#lib/components/ui/switch/index.js';
	import Backdrop from './backdrop.svelte';
	import { useAccentArt, useAllIcons, useTileRadius } from './sections.svelte.js';

	const icons = useAllIcons();
	const art = useAccentArt();
	let on = $state<Record<string, boolean>>({ 'Snap to pixels': true, 'Preview on dark': true });
	const Chevron = $derived(icons['chevron-right']);
	const radius = useTileRadius();
</script>

<Backdrop art={art()} class="flex items-center justify-center p-6">
	<div
		class="w-full max-w-[300px] bg-background p-2 text-[13px] shadow-xl"
		style:border-radius={radius.panel}
	>
		{#each TOGGLES as [slot, label] (label)}
			{@const Icon = icons[slot]}
			<!-- The Switch is a whole row; reversed, its label sits left by the
			     icon and its track goes to the far right, like the settings rows. -->
			<div class="flex h-10 items-center pl-2">
				<!-- The icon takes its label's color: the Switch dims the label when off. -->
				<Icon
					size={16}
					strokeWidth={1.5}
					class={cn(
						'shrink-0 transition-[color] duration-80',
						on[label] ? 'text-foreground' : 'text-muted-foreground',
					)}
				/>
				<Switch
					class="min-w-0 flex-1 flex-row-reverse justify-between pl-3 pr-2"
					{label}
					checked={!!on[label]}
					onToggle={() => (on = { ...on, [label]: !on[label] })}
				/>
			</div>
		{/each}
		<div class="my-1 h-px bg-border"></div>
		{#each LINKS as [slot, label] (label)}
			{@const Icon = icons[slot]}
			<div class="flex h-10 items-center gap-3 px-2">
				<Icon size={16} strokeWidth={1.5} class="text-muted-foreground" />
				<span class="mr-auto">{label}</span>
				<Chevron size={16} strokeWidth={1.5} class="text-muted-foreground" />
			</div>
		{/each}
	</div>
</Backdrop>
