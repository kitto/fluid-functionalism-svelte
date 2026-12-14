<!-- Ported from mickadesign/fluid-functionalism lib/docs/icons/sections.tsx @ d26eb157 (ComposerTile) -->
<script lang="ts" module>
	// ── An AI composer, mid-conversation ─────────────────────────

	const THREAD: { from: 'you' | 'ai'; text: string }[] = [
		{ from: 'you', text: 'Why do my icons look blurry at 16px?' },
		{
			from: 'ai',
			text: 'Strokes sit on half pixels. Snap each one to the 24 grid and keep 3 units between parts so they never merge.',
		},
		{ from: 'you', text: 'And why does the circle look smaller than the square?' },
		{
			from: 'ai',
			text: 'Optical size. Draw circles to 20 units and squares to 18, so both read the same weight.',
		},
	];
</script>

<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { typeClass } from '#lib/type-scale.js';
	import { surfaceClasses } from '#lib/surface-classes.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Tooltip, TooltipGroup } from '#lib/components/ui/tooltip/index.js';
	import { useAllIcons, useTileRadius } from './sections.svelte.js';

	const icons = useAllIcons();
	const Send = $derived(icons['arrow-up']);
	const radius = useTileRadius();
</script>

{#snippet tool(slot: string, label: string)}
	{@const Icon = icons[slot]}
	<Tooltip content={label}>
		{#snippet children(props)}
			<Button {...props} size="icon-compact" variant="ghost" aria-label={label}>
				<Icon size={16} strokeWidth={1.5} />
			</Button>
		{/snippet}
	</Tooltip>
{/snippet}

<!-- A dark tile in either theme, so its text and surfaces take the dark tokens. -->
<div
	class="dark relative aspect-[3/4] overflow-hidden bg-[#1c1c1c]"
	style:border-radius={radius.tile}
>
	<!-- The thread at one and a half times its size, held by its bottom
	     left corner: the tile shows the icons under an answer and in the
	     composer, and crops the rest. p-4 scales to the other tiles' p-6. -->
	<div class="absolute inset-0 flex origin-bottom-left scale-[1.5] flex-col justify-end gap-3 p-4">
		{#each THREAD as { from, text }, i (i)}
			{#if from === 'you'}
				<!-- ChatMessage's user bubble: the accent mixed into the page. -->
				<div
					class={cn(
						'ml-auto max-w-[80%] bg-[color-mix(in_oklab,var(--accent),var(--background)_45%)] px-3.5 py-2 text-foreground',
						typeClass('subtitle'),
					)}
					style:border-radius={radius.bubble}
				>
					{text}
				</div>
			{:else}
				<!-- ChatMessage's reply: plain text, no bubble. -->
				<div class="max-w-[92%]">
					<p class={cn('py-2 text-foreground', typeClass('subtitle'))}>{text}</p>
					<!-- The answer's actions, under the message. -->
					<TooltipGroup>
						<div class="mt-1 flex">
							{@render tool('copy', 'Copy')}
							{@render tool('thumbs-up', 'Good answer')}
							{@render tool('thumbs-down', 'Bad answer')}
							{@render tool('refresh', 'Retry')}
							{@render tool('share', 'Share')}
						</div>
					</TooltipGroup>
				</div>
			{/if}
		{/each}
		<!-- The real InputMessage frame, a step lighter (surface 4) so it reads on the dark tile. -->
		<div class={cn('p-3', surfaceClasses(4, 4))} style:border-radius={radius.panel}>
			<p class="px-1 pb-3 text-[13px] text-muted-foreground">
				Ask about any icon, @ to mention a slot
			</p>
			<TooltipGroup>
				<div class="flex items-center">
					{@render tool('plus', 'Add')}
					{@render tool('paperclip', 'Attach')}
					{@render tool('at-sign', 'Mention')}
					<span class="ml-auto flex items-center gap-1">
						{@render tool('mic', 'Dictate')}
						<Tooltip content="Send">
							{#snippet children(props)}
								<Button {...props} size="icon-compact" aria-label="Send">
									<Send size={16} strokeWidth={1.5} />
								</Button>
							{/snippet}
						</Tooltip>
					</span>
				</div>
			</TooltipGroup>
		</div>
	</div>
</div>
