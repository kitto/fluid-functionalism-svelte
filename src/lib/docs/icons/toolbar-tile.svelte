<!-- Ported from mickadesign/fluid-functionalism lib/docs/icons/sections.tsx @ d26eb157 (ToolbarTile) -->
<script lang="ts" module>
	// ── A writing toolbar over its own text ──────────────────────

	const FORMAT: (string | null)[] = [
		'mouse-pointer-2',
		'pencil',
		'underline',
		'strikethrough',
		null,
		'link',
		'code',
		null,
		'trash',
		'list-ordered',
		'list-checks',
		'quote',
	];

	// One row always: as the tile narrows, these go first, then the second set
	// (a phone keeps six).
	// The cursor, pencil, link and trash always stay, one per group.
	const FORMAT_DROP: Record<string, string> = {
		strikethrough: 'hidden @[440px]:inline-flex',
		'list-checks': 'hidden @[440px]:inline-flex',
		quote: 'hidden @[440px]:inline-flex',
		underline: 'hidden @[270px]:inline-flex',
		code: 'hidden @[270px]:inline-flex',
		'list-ordered': 'hidden @[330px]:inline-flex',
	};

	const FORMAT_LABEL: Record<string, string> = {
		'mouse-pointer-2': 'Select',
		pencil: 'Edit',
		underline: 'Underline',
		strikethrough: 'Strikethrough',
		link: 'Link',
		code: 'Code',
		trash: 'Delete',
		'list-ordered': 'Numbered list',
		'list-checks': 'Checklist',
		quote: 'Quote',
	};
</script>

<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Tooltip, TooltipGroup } from '#lib/components/ui/tooltip/index.js';
	import Backdrop from './backdrop.svelte';
	import { useAccentArt, useAllIcons, useTileRadius } from './sections.svelte.js';

	const icons = useAllIcons();
	const art = useAccentArt();
	const radius = useTileRadius();
</script>

<Backdrop art={art()} class="@container flex flex-col justify-center gap-6 p-8 max-sm:p-6">
	<!-- A heading in the site's Headings font (the right panel's setting, or F). -->
	<h2
		class="font-heading-display relative text-[34px] leading-[1.15]"
		style:color="#fff"
		style:font-variation-settings={fontWeights.semibold}
	>
		Every detail holds at 16px
	</h2>
	<!-- Real toolbar buttons: hover, press and a tooltip on each. Kept in
	     the dark theme so it reads the same on the accent in either mode. -->
	<TooltipGroup>
		<div
			class="dark relative flex w-max items-center bg-background p-1.5 text-foreground shadow-xl"
			style:border-radius={radius.panel}
		>
			{#each FORMAT as slot, i (slot ?? `sep-${i}`)}
				{#if !slot}
					<span class="mx-1 h-5 w-px bg-border"></span>
				{:else}
					{@const Icon = icons[slot]}
					<Tooltip content={FORMAT_LABEL[slot]}>
						{#snippet children(props)}
							<!-- Larger than a compact toolbar, so the icons read from afar. -->
							<Button
								{...props}
								size="icon"
								variant="ghost"
								aria-label={FORMAT_LABEL[slot]}
								class={cn('!size-10 [&_svg]:!size-5', FORMAT_DROP[slot])}
							>
								<Icon size={20} strokeWidth={1.5} />
							</Button>
						{/snippet}
					</Tooltip>
				{/if}
			{/each}
		</div>
	</TooltipGroup>
</Backdrop>
