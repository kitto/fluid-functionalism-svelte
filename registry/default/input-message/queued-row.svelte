<!-- Ported from mickadesign/fluid-functionalism registry/default/input-message.tsx @ 033f95e7 (QueuedRow) -->
<script lang="ts">
	import { tick } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import type { HTMLButtonAttributes } from 'svelte/elements';
	import { cn } from '#lib/utils.js';
	import { spring } from '#lib/springs.js';
	import { fontWeights } from '#lib/font-weight.js';
	import {
		motion,
		motionStyle,
		presence,
		type MotionTarget,
		type ReorderItemProps,
		type MotionProps,
	} from '#lib/motion/index.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { useSize } from '#lib/size-context/index.js';
	import { Tooltip } from '#lib/components/ui/tooltip/index.js';
	import type { QueuedMessage } from './input-message.svelte.js';

	// ─── Queued message row ───────────────────────────────────────────────────
	// A pending message in the queue: a recessed, draggable row that reads as
	// "staged, not live". Double-click (or Enter/F2) edits it back into the
	// composer; the hover-revealed × (or Delete) removes it; drag — or Alt+↑/↓ —
	// reorders. Top of the list is next to dispatch.
	interface QueuedRowProps {
		item: QueuedMessage;
		index: number;
		total: number;
		reduceMotion: boolean;
		isTouch: boolean;
		onEdit: (item: QueuedMessage) => void;
		onRemove: (item: QueuedMessage) => void;
		onMove: (item: QueuedMessage, dir: -1 | 1) => void;
		/** Svelte: the group's `Reorder.Item`, as an attachment factory. */
		reorderItem: (props: () => ReorderItemProps<QueuedMessage>) => Attachment<HTMLElement>;
		/** Svelte: AnimatePresence initial={false}, from the group's presence group. */
		initial: (target: MotionTarget) => MotionTarget | false;
	}

	let {
		item,
		index,
		total,
		reduceMotion,
		isTouch,
		onEdit,
		onRemove,
		onMove,
		reorderItem,
		initial,
	}: QueuedRowProps = $props();

	const icons = useIcons();
	const XIcon = $derived(icons.x);
	const ImageIcon = $derived(icons.image);
	const sizeClasses = useSize();
	const compactStep = $derived(sizeClasses.variant === 'compact');
	const fileCount = $derived(item.files.length);
	const label = $derived(item.text || `${fileCount} attachment${fileCount === 1 ? '' : 's'}`);
	const rowMotion = (): MotionProps => ({
		initial: initial(reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97 }),
		animate: { opacity: 1, scale: 1 },
		transition: spring.fast,
	});
</script>

<!-- Enter: spring-fast chip category. Exit slightly faster (0.06s linear),
     per motion-guidelines.md. Reduced-motion drops the scale. -->
<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions (upstream's Reorder.Item: a focusable li whose keys edit, remove and move it) -->
<li
	{@attach reorderItem(() => ({ value: item, transition: spring.fast }))}
	style={motionStyle(rowMotion)}
	{@attach motion(rowMotion)}
	out:presence={{
		exit: reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, transition: spring.fast.exit },
		transition: spring.fast,
	}}
	aria-label={`Queued message ${index + 1} of ${total}: ${label}`}
	tabindex={0}
	ondblclick={() => onEdit(item)}
	onkeydown={(e) => {
		if (e.key === 'Enter' || e.key === 'F2') {
			e.preventDefault();
			onEdit(item);
		} else if (e.key === 'Delete' || e.key === 'Backspace') {
			e.preventDefault();
			onRemove(item);
		} else if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
			e.preventDefault();
			onMove(item, e.key === 'ArrowUp' ? -1 : 1);
			// Svelte: a keyed {#each} moves this row's own node to its new place, which blurs it
			// (React moves the sibling instead). Keep focus on the row that moved.
			const row = e.currentTarget;
			void tick().then(() => {
				if (row.isConnected && document.activeElement !== row) row.focus({ preventScroll: true });
			});
		}
	}}
	class={cn(
		// Fixed height (was py-1.5 around a 19.5px line box ≈ 31.5px) so the
		// text-box trim on the label doesn't shrink the row.
		'group/qrow flex items-center gap-2 rounded-lg bg-muted',
		compactStep
			? 'h-7 px-2 text-[length:var(--fs-body-compact,12px)] leading-[var(--lh-body-compact,18px)]'
			: 'h-8 px-2.5 text-[length:var(--fs-body,13px)] leading-[var(--lh-body,20px)]',
		'text-foreground select-none outline-none',
		'cursor-grab active:cursor-grabbing',
		'focus-visible:ring-1 focus-visible:ring-[color:var(--focus-ring,#6B97FF)]',
	)}
	style:font-variation-settings={fontWeights.normal}
>
	{#if fileCount > 0}
		<span class="flex shrink-0 items-center gap-0.5 text-muted-foreground">
			<ImageIcon size={13} />
			{#if item.text}<span class="tabular-nums">{fileCount}</span>{/if}
		</span>
	{/if}
	<!-- py-1/-my-1 keeps truncate's overflow:hidden from clipping
	     ascenders/descenders outside the trimmed box. -->
	<span class="min-w-0 flex-1 truncate [text-box:trim-both_cap_alphabetic] py-1 -my-1">{label}</span
	>
	<Tooltip content="Remove" side="top">
		{#snippet children(triggerProps)}
			<!-- Stop the pointer-down from starting a Reorder drag, and the click
			     from bubbling to the row's double-click/edit handler. -->
			{@const onTriggerPointerDown = triggerProps.onpointerdown as
				((e: PointerEvent) => void) | undefined}
			{@const onTriggerClick = triggerProps.onclick as ((e: MouseEvent) => void) | undefined}
			<button
				{...triggerProps as HTMLButtonAttributes}
				onpointerdown={(e) => {
					e.stopPropagation();
					onTriggerPointerDown?.(e);
				}}
				onclick={(e) => {
					e.stopPropagation();
					onRemove(item);
					onTriggerClick?.(e);
				}}
				type="button"
				aria-label={`Remove queued message: ${label}`}
				class={cn(
					triggerProps.class as string | undefined,
					'relative shrink-0 flex h-5 w-5 items-center justify-center rounded-full',
					'text-muted-foreground hover:text-foreground hover:bg-hover',
					// A 32px target that stays inside the row's padding.
					'before:absolute before:-inset-1.5',
					// Hover devices reveal × on row-hover; touch has no hover, so keep
					// it persistently visible there.
					isTouch
						? 'opacity-100'
						: 'opacity-0 group-hover/qrow:opacity-100 focus-visible:opacity-100',
					'transition-opacity duration-80 cursor-pointer outline-none',
					'focus-visible:ring-1 focus-visible:ring-[color:var(--focus-ring,#6B97FF)]',
				)}
			>
				<XIcon size={13} strokeWidth={2.5} />
			</button>
		{/snippet}
	</Tooltip>
</li>
