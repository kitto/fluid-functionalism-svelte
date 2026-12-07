<!-- Ported from mickadesign/fluid-functionalism registry/default/input-message.tsx @ 033f95e7 (FilePreviewTile) -->
<script lang="ts">
	import type { HTMLButtonAttributes } from 'svelte/elements';
	import { cn } from '#lib/utils.js';
	import { spring } from '#lib/springs.js';
	import {
		layoutPosition,
		motion,
		motionStyle,
		presence,
		type MotionTarget,
		type MotionProps,
	} from '#lib/motion/index.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { nestedRadius, useShape } from '#lib/shape-context/index.js';
	import { FileThumbnail } from '#lib/components/ui/file-thumbnail/index.js';
	import { Tooltip } from '#lib/components/ui/tooltip/index.js';

	// ─── File preview tile ────────────────────────────────────────────────────
	// Composer-row tile: a FileThumbnail wrapped with enter/exit motion and a
	// hover-revealed remove (×) button.
	interface FilePreviewTileProps {
		file: File;
		onRemove: () => void;
		size: number;
		isTouch: boolean;
		/** Svelte: AnimatePresence initial={false}, from the row's presence group. */
		initial: (target: MotionTarget) => MotionTarget | false;
	}

	let { file, onRemove, size, isTouch, initial }: FilePreviewTileProps = $props();

	const icons = useIcons();
	const XIcon = $derived(icons.x);
	const shape = useShape();
	// The tile sits 8px inside the composer's container edge. Derive its curve
	// from that actual inset instead of reusing the popup-specific 4px pair.
	const radius = $derived(nestedRadius(shape.containerRadius, 8));
	const tileMotion = (): MotionProps => ({
		initial: initial({ opacity: 0, scale: 0.9 }),
		animate: { opacity: 1, scale: 1 },
		transition: spring.fast,
	});
</script>

<!-- `layout` animates sibling tiles into the gap when one is removed.
     Enter: spring.fast (0.08s) — the small-state-flip tier per motion-guidelines.md.
     Exit: 0.06s linear — "exits should be slightly faster than enter",
     matches CheckboxGroup's hover-bg pattern.
     `cursor-default` opts out of the parent's `cursor-text` so hovering
     a preview tile doesn't look like it'll land in the textarea.
     Svelte: tiles are one fixed size, so `layout` is the adapter's position slide. Upstream's
     `mode="popLayout"` has no effect here: PopChild needs a ref to measure the child, and
     FilePreviewTile takes none, so the leaving tile keeps its place until its exit ends and its
     siblings slide after. No `pop`, to match. -->
<div
	style={motionStyle(tileMotion)}
	{@attach motion(tileMotion)}
	{@attach layoutPosition(() => ({ transition: spring.fast }))}
	out:presence={{ exit: { opacity: 0, scale: 0.9, transition: spring.fast.exit } }}
	class="relative shrink-0 cursor-default group/tile"
>
	<FileThumbnail {file} {size} {radius} />
	<Tooltip content="Remove" side="top">
		{#snippet children(triggerProps)}
			<!-- Svelte: the button's own click runs first, then the Tooltip's, as mergeProps
			     chains them. -->
			{@const onTriggerClick = triggerProps.onclick as ((e: MouseEvent) => void) | undefined}
			<button
				{...triggerProps as HTMLButtonAttributes}
				onclick={(e) => {
					e.stopPropagation();
					onRemove();
					onTriggerClick?.(e);
				}}
				type="button"
				aria-label={`Remove ${file.name}`}
				class={cn(
					triggerProps.class as string | undefined,
					// Force the light-mode palette (dark circle + white X) regardless
					// of theme — the close badge needs to read as a "delete affordance"
					// over arbitrary image/PDF content, so it sits at a fixed contrast
					// instead of flipping with the surrounding surface.
					'absolute top-1 right-1 w-5 h-5 rounded-full bg-neutral-900 text-white transition-opacity duration-80 flex items-center justify-center cursor-pointer outline-none focus-visible:ring-1 focus-visible:ring-[color:var(--focus-ring,#6B97FF)]',
					// The 20px badge takes taps across a 32px square (a pseudo-element
					// that stays inside the tile's corner).
					'before:absolute before:-inset-1.5',
					// Hover devices reveal × on tile-hover; touch has no hover, so keep
					// it persistently visible there. While hidden it must not take
					// taps meant for the thumbnail.
					isTouch
						? 'opacity-100'
						: 'pointer-events-none opacity-0 group-hover/tile:pointer-events-auto group-hover/tile:opacity-100 focus-visible:pointer-events-auto focus-visible:opacity-100',
				)}
			>
				<XIcon size={12} strokeWidth={2.5} />
			</button>
		{/snippet}
	</Tooltip>
</div>
