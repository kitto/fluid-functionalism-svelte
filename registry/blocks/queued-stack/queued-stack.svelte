<!-- Ported from mickadesign/fluid-functionalism registry/blocks/queued-stack.tsx @ d26eb157 (QueuedStack) -->
<script lang="ts">
	import { untrack } from 'svelte';
	import type { HTMLAttributes, HTMLButtonAttributes } from 'svelte/elements';
	import { on } from 'svelte/events';
	import { fontWeights } from '#lib/font-weight.js';
	import {
		animationControls,
		layoutId,
		motion,
		motionStyle,
		presence,
		presenceGroup,
		type MotionProps,
	} from '#lib/motion/index.js';
	import { FileThumbnail } from '#lib/components/ui/file-thumbnail/index.js';
	import { Tooltip, TooltipGroup } from '#lib/components/ui/tooltip/index.js';
	import type { QueuedMessage } from '#lib/components/ui/input-message/index.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { nestedRadius, useShape } from '#lib/shape-context/index.js';
	import { useSizeVariant, typeClass } from '#lib/size-context/index.js';
	import { spring } from '#lib/springs.js';
	import {
		STACK_GAP,
		STACK_MAX_PEEK,
		STACK_PEEK,
		STACK_SCALE,
		collapsedStackHeight,
		useQueueCardHeight,
		type QueuedStackProps,
	} from './queued-stack.svelte.js';

	// ---------------------------------------------------------------------------
	// Sonner-style queued-message stack, shared by the InputMessage docs demos
	// (QueuedChatDemo and the playground). Collapsed cards fan out on hover (tap
	// on touch), drag reorders while expanded, a gutter arrow surfaces the total
	// count once cards overflow the visible peeks, × removes and ✎/double-click
	// edits a card back into the composer.
	// ---------------------------------------------------------------------------

	let { queue, onQueueChange, onEdit, onRemove, bottom, morphLayoutId }: QueuedStackProps =
		$props();

	const shape = useShape();
	const sizeVariant = useSizeVariant();
	const compactStep = $derived(sizeVariant() === 'compact');
	const queueCardHeight = useQueueCardHeight();
	const cardH = $derived(queueCardHeight());
	// Default cards leave 8px around a 28px preview; compact leaves ~7px
	// around 24px inside 38px. The first preview reaches the card's leading
	// corner, so its curve follows the outer card concentrically.
	const attachmentRadius = $derived(nestedRadius(shape.bgRadius, compactStep ? 7 : 8));
	const icons = useIcons();
	const XIcon = $derived(icons.x);
	const PencilIcon = $derived(icons.pencil);
	const ChevronDownIcon = $derived(icons['chevron-down']);
	const CornerDownRightIcon = $derived(icons['corner-down-right']);

	// ── Stack geometry.
	const stackCount = $derived(queue.length);
	const collapsedStackH = $derived(collapsedStackHeight(stackCount, cardH));
	const expandedStackH = $derived(stackCount * cardH + Math.max(stackCount - 1, 0) * STACK_GAP);
	// Collapsed, only the front card + STACK_MAX_PEEK peeks are visible; anything
	// deeper is hidden. Surface that overflow as a count on the gutter arrow.
	const hiddenCount = $derived(Math.max(0, stackCount - (STACK_MAX_PEEK + 1)));

	// ── Drag-to-reorder the (expanded) stack. The dragged card follows the
	// pointer; the rest snap to slots; on release it snaps too. Window listeners
	// so release works anywhere.
	let stackEl = $state<HTMLDivElement | null>(null);
	let stackHovered = $state(false);
	let pointerDownId = $state<string | null>(null);
	let draggingId = $state<string | null>(null);
	let dragY = $state(0);
	let dragStartY = 0;

	// Touch devices have no hover, so the stack can't fan out on pointer-over.
	// Track `(hover: none)` to drive a tap-to-expand affordance instead: tapping
	// a collapsed card expands the stack and pins it open until the collapse
	// button is tapped.
	let isTouch = $state(false);
	let tapExpanded = $state(false);
	$effect(() => {
		const mq = window.matchMedia('(hover: none)');
		const update = () => (isTouch = mq.matches);
		update();
		mq.addEventListener('change', update);
		return () => mq.removeEventListener('change', update);
	});
	// Collapse the (touch) stack whenever it empties, so a fresh fill starts
	// collapsed rather than re-opening from the previous pinned state.
	$effect.pre(() => {
		if (queue.length === 0 && tapExpanded) tapExpanded = false;
	});

	const stackExpanded = $derived(
		stackHovered || pointerDownId !== null || draggingId !== null || tapExpanded,
	);
	const slotY = (i: number) => -i * (cardH + STACK_GAP);

	// ── Enqueue feedback: once the collapsed stack hits its peek cap, a new
	// message lands out of sight with no visible change. Recoil the whole stack
	// (a quick spring settle) on every growth so each enqueue is felt. Skip while
	// expanded (the card is already visible) and on the first fill (0 → N), where
	// the stack appearing is its own feedback.
	const stackBump = animationControls();
	let prevStackCount = untrack(() => queue.length);
	$effect(() => {
		const count = stackCount;
		const expanded = stackExpanded;
		const prev = prevStackCount;
		prevStackCount = count;
		if (count > prev && prev > 0 && !expanded) {
			stackBump.set({ y: -7 });
			void stackBump.start({
				y: 0,
				transition: { type: 'spring', duration: 0.42, bounce: 0.5 },
			});
		}
		// Acts only when the count grew; the other deps re-run it as a no-op.
	});

	$effect(() => {
		const downId = pointerDownId;
		const h = cardH;
		if (!downId) return;
		let started = false;
		const onMove = (e: PointerEvent) => {
			const el = stackEl;
			if (!el) return;
			if (!started) {
				if (Math.abs(e.clientY - dragStartY) < 4) return;
				started = true;
				draggingId = downId;
			}
			const rect = el.getBoundingClientRect();
			const fromBottom = rect.bottom - e.clientY;
			const q = queue;
			const slot = Math.max(0, Math.min(q.length - 1, Math.floor(fromBottom / (h + STACK_GAP))));
			const cur = q.findIndex((x) => x.id === downId);
			if (cur !== -1 && cur !== slot) {
				const moved = q[cur];
				const next = [...q];
				next.splice(cur, 1);
				next.splice(slot, 0, moved);
				onQueueChange(next);
			}
			const minY = -(queue.length - 1) * (h + STACK_GAP);
			dragY = Math.max(minY, Math.min(0, e.clientY - rect.bottom + h / 2));
		};
		const onUp = () => {
			pointerDownId = null;
			draggingId = null;
		};
		const offMove = on(window, 'pointermove', onMove);
		const offUp = on(window, 'pointerup', onUp);
		const offCancel = on(window, 'pointercancel', onUp);
		return () => {
			offMove();
			offUp();
			offCancel();
		};
	});

	// Svelte: AnimatePresence initial={false} around the cards.
	const cards = presenceGroup();
	const stackMotion = (): MotionProps => ({
		initial: { opacity: 0 },
		animate: { opacity: 1, height: stackExpanded ? expandedStackH : collapsedStackH },
		transition: { ...spring.moderate, bounce: 0 },
	});
	const countMotion = (): MotionProps => ({
		initial: { opacity: 0, scale: 0.6 },
		animate: { opacity: 1, scale: 1 },
		transition: spring.fast,
	});
</script>

<!-- Svelte: a Tooltip's trigger props come in as `triggerProps`; the button's own pointerdown
     and click run first, then the Tooltip's, as Radix's Slot chains them. -->
{#snippet iconButton(
	triggerProps: Record<string, unknown>,
	label: string,
	onActivate: () => void,
	icon: 'pencil' | 'x',
	className: string,
)}
	{@const onTriggerPointerDown = triggerProps.onpointerdown as
		((e: PointerEvent) => void) | undefined}
	{@const onTriggerClick = triggerProps.onclick as ((e: MouseEvent) => void) | undefined}
	<button
		{...triggerProps as HTMLButtonAttributes}
		type="button"
		onpointerdown={(e) => {
			e.stopPropagation();
			onTriggerPointerDown?.(e);
		}}
		onclick={(e) => {
			e.stopPropagation();
			onActivate();
			onTriggerClick?.(e);
		}}
		aria-label={label}
		class={[triggerProps.class as string | undefined, className]}
	>
		{#if icon === 'pencil'}
			<PencilIcon size={14} strokeWidth={2} />
		{:else}
			<XIcon size={14} strokeWidth={2.5} />
		{/if}
	</button>
{/snippet}

{#if stackCount > 0}
	<!-- svelte-ignore a11y_no_static_element_interactions -- as upstream: hover only fans the stack out; nothing is reachable by hover alone -->
	<div
		bind:this={stackEl}
		class="absolute inset-x-0 z-10"
		style:bottom="{bottom}px"
		style={motionStyle(stackMotion)}
		{@attach motion(stackMotion)}
		out:presence={{ exit: { opacity: 0 }, transition: { ...spring.moderate, bounce: 0 } }}
		onmouseenter={() => (stackHovered = true)}
		onmouseleave={() => (stackHovered = false)}
	>
		<!-- Recoils as a whole on enqueue (see stackBump) so a message
		     landing behind the peek cap is still felt by the user. -->
		<div {@attach stackBump.attach} {@attach cards.attach} class="absolute inset-0">
			{#if isTouch && stackExpanded}
				<!-- Touch: the stack stays pinned open, so it needs an explicit way
				     back. The collapse button takes the gutter slot the arrow + count
				     occupied while collapsed. -->
				<Tooltip content="Collapse" side="left">
					{#snippet children(triggerProps)}
						{@const onTriggerPointerDown = triggerProps.onpointerdown as
							((e: PointerEvent) => void) | undefined}
						{@const onTriggerClick = triggerProps.onclick as ((e: MouseEvent) => void) | undefined}
						<button
							{...triggerProps as HTMLButtonAttributes}
							type="button"
							onpointerdown={(e) => {
								e.stopPropagation();
								onTriggerPointerDown?.(e);
							}}
							onclick={(e) => {
								e.stopPropagation();
								tapExpanded = false;
								onTriggerClick?.(e);
							}}
							aria-label="Collapse queued messages"
							class={[
								triggerProps.class as string | undefined,
								`absolute bottom-0 left-0 flex items-center justify-center text-muted-foreground outline-none hover:text-foreground focus-visible:ring-1 focus-visible:ring-[color:var(--focus-ring,#6B97FF)] ${shape.button}`,
							]}
							style:height="{cardH}px"
							style:width="40px"
						>
							<ChevronDownIcon size={18} strokeWidth={2} />
						</button>
					{/snippet}
				</Tooltip>
			{:else}
				<Tooltip content={`${stackCount} queued message${stackCount === 1 ? '' : 's'}`} side="left">
					{#snippet children(triggerProps)}
						<div
							{...triggerProps as HTMLAttributes<HTMLDivElement>}
							class={[
								triggerProps.class as string | undefined,
								'absolute bottom-0 left-0 flex items-center justify-end gap-1 pr-1 text-muted-foreground',
							]}
							style:height="{cardH}px"
							style:width="40px"
						>
							<!-- Total queued count, to the LEFT of the arrow — surfaced once
							     the stack overflows its visible peeks, and kept visible on
							     hover too. justify-end pins the arrow so the number fades in
							     beside it without nudging it. -->
							{#if hiddenCount > 0}
								<span
									style={motionStyle(countMotion)}
									{@attach motion(countMotion)}
									out:presence={{ exit: { opacity: 0, scale: 0.6 }, transition: spring.fast }}
									class="pointer-events-none text-[length:var(--fs-micro-compact,10px)] leading-none tabular-nums text-muted-foreground"
									style:font-variation-settings={fontWeights.semibold}>{stackCount}</span
								>
							{/if}
							<CornerDownRightIcon size={16} strokeWidth={2} />
						</div>
					{/snippet}
				</Tooltip>
			{/if}
			{#each queue as item, i (item.id)}
				{@const peek = Math.min(i, STACK_MAX_PEEK)}
				{@const isDragging = draggingId === item.id}
				{@const target = stackExpanded
					? {
							y: isDragging ? dragY : slotY(i),
							scale: isDragging ? 1.03 : 1,
							opacity: 1,
						}
					: {
							y: -peek * STACK_PEEK,
							scale: 1 - peek * STACK_SCALE,
							opacity: i <= STACK_MAX_PEEK ? 1 : 0,
						}}
				{@const cardMotion = (): MotionProps => ({
					initial: cards.initial({ opacity: 0, y: 14, scale: 0.96 }),
					animate: target,
					transition: isDragging ? { duration: 0 } : spring.moderate,
				})}
				<!-- Share a layoutId with the sent bubble to morph — but only
				     for text-only messages. With attachments the layouts
				     differ too much (inline vs stacked), so it dispatches
				     without a morph target and fades instead.

				     Drop the layoutId while ANY drag is in progress: a card
				     is positioned with an animated `y`, and framer's layout
				     projection (driven by layoutId) fights that transform
				     every frame — which made dragging a card into slot 0
				     (place 1) fail to settle. The morph only needs the
				     layoutId at dispatch (unmount), never mid-drag. -->
				<!-- svelte-ignore a11y_no_static_element_interactions, a11y_click_events_have_key_events -- as upstream: the card is a pointer surface; its Edit and Remove buttons are the keyboard path -->
				<div
					{@attach layoutId(() => ({
						id:
							morphLayoutId && pointerDownId === null && item.files.length === 0
								? morphLayoutId(item)
								: undefined,
					}))}
					ondblclick={() => onEdit(item)}
					onclick={() => {
						// Touch tap-to-expand: a collapsed pile fans out on tap
						// (there's no hover to fan it out). No-op once expanded so
						// it doesn't swallow drags or button taps.
						if (isTouch && !stackExpanded) tapExpanded = true;
					}}
					onpointerdown={(e) => {
						if (!stackExpanded || e.button !== 0) return;
						dragStartY = e.clientY;
						dragY = slotY(i);
						pointerDownId = item.id;
					}}
					style={motionStyle(cardMotion)}
					{@attach motion(cardMotion)}
					out:presence={{
						exit: { opacity: 0, scale: 0.9, transition: { duration: 0.12 } },
					}}
					style:height="{cardH}px"
					style:transform-origin="bottom center"
					style:z-index={isDragging ? 200 : 100 - i}
					style:cursor={stackExpanded ? 'grab' : 'default'}
					style:touch-action={stackExpanded ? 'none' : undefined}
					class="group/qm absolute bottom-0 left-10 right-10 flex select-none items-center bg-[color-mix(in_oklab,var(--accent),var(--background)_68%)] {compactStep
						? `gap-1.5 ${item.files.length > 0 ? 'pl-1.5' : 'pl-3'} pr-1`
						: `gap-2 ${item.files.length > 0 ? 'pl-2' : 'pl-3.5'} pr-1.5`} {typeClass(
						'subtitle',
						compactStep ? 'compact' : 'default',
					)} text-muted-foreground shadow-surface-3 active:cursor-grabbing {shape.bg}"
				>
					<!-- Once expanded the card is draggable: claim the vertical
					     gesture so a touch-drag reorders instead of scrolling
					     the transcript underneath.
					     Equal left/right gutters (the left holds the queue icon)
					     so the cards sit centered above the composer.
					     With attachments, use 8px side padding to match the ~8px
					     above/below the 28px thumbnail in the 44px card (square
					     inset); otherwise the roomier 14px for text-only cards. -->
					{#if item.files.length > 0}
						<div class="pointer-events-none flex shrink-0 items-center gap-1">
							{#each item.files.slice(0, 3) as f, fi (`${f.name}-${f.size}-${fi}`)}
								<FileThumbnail file={f} size={compactStep ? 24 : 28} radius={attachmentRadius} />
							{/each}
							{#if item.files.length > 3}
								<span
									class="flex {compactStep
										? 'h-6 w-6'
										: 'h-7 w-7'} items-center justify-center bg-background/40 text-[length:var(--fs-micro,11px)] leading-[var(--lh-micro,14px)] tabular-nums text-foreground"
									style:border-radius="{attachmentRadius}px">+{item.files.length - 3}</span
								>
							{/if}
						</div>
					{/if}
					<span class="pointer-events-none min-w-0 flex-1 truncate"
						>{item.text ||
							`${item.files.length} attachment${item.files.length === 1 ? '' : 's'}`}</span
					>
					<!-- Edit (same as double-click) then remove. On hover-capable
					     devices the group is hidden until the card is hovered — so
					     it's out of layout by default and the text gets the full
					     width. On touch (no hover) it's always shown. -->
					<div
						class="shrink-0 items-center gap-1 {isTouch ? 'flex' : 'hidden group-hover/qm:flex'}"
					>
						<!-- Edit and Remove share one gliding tooltip. -->
						<TooltipGroup>
							<Tooltip content="Edit" side="top">
								{#snippet children(triggerProps)}
									{@render iconButton(
										triggerProps,
										`Edit queued message: ${item.text}`,
										() => onEdit(item),
										'pencil',
										`flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center ${shape.button} text-muted-foreground outline-none hover:bg-hover hover:text-foreground focus-visible:ring-1 focus-visible:ring-[color:var(--focus-ring,#6B97FF)]`,
									)}
								{/snippet}
							</Tooltip>
							<Tooltip content="Remove" side="top">
								{#snippet children(triggerProps)}
									{@render iconButton(
										triggerProps,
										`Remove queued message: ${item.text}`,
										() => onRemove(item),
										'x',
										`flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center ${shape.button} text-muted-foreground outline-none hover:bg-hover hover:text-foreground focus-visible:ring-1 focus-visible:ring-[color:var(--focus-ring,#6B97FF)]`,
									)}
								{/snippet}
							</Tooltip>
						</TooltipGroup>
					</div>
				</div>
			{/each}
		</div>
	</div>
{/if}
