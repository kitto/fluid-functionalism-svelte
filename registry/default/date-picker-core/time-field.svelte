<!-- Ported from mickadesign/fluid-functionalism registry/default/date-picker-core.tsx @ 6c7bfa59 (TimeField) -->
<script lang="ts">
	// ---------------------------------------------------------------------------
	// Time field: an editable time with its own slot-list popover
	// ---------------------------------------------------------------------------
	import type { Snippet } from 'svelte';
	import { cn } from '#lib/utils.js';
	import { usePopupShape } from '#lib/shape-context/index.js';
	import { useSize } from '#lib/size-context/index.js';
	import { popupScrollAreaClass, popupViewportClass } from '#lib/popup/index.js';
	import { useFluidHover, useRegisterFluidHoverItem } from '#lib/hooks/use-fluid-hover.svelte.js';
	import { FluidHoverHighlight } from '#lib/components/ui/fluid-hover-highlight/index.js';
	import { ScrollArea } from '#lib/components/ui/scroll-area/index.js';
	import TimeRow from './time-row.svelte';
	import {
		formatDuration,
		formatTime,
		nearestSlotIndex,
		parseTime,
		type DatePickerPopoverComponent,
		type SegmentScope,
		type TimeSlot,
	} from './date-picker-core.js';

	interface TimeFieldProps {
		Popover: DatePickerPopoverComponent;
		value: number | null;
		onCommit: (minutes: number) => void;
		slots: TimeSlot[];
		hourCycle: 12 | 24;
		locale?: string;
		placeholder: string;
		label: string;
		disabled?: boolean;
		scope: SegmentScope;
		index: number;
		segmentClass: string;
		/** Where the list opens when there is no value (now, or the start). */
		fallback: number;
		/** An icon inside the field, before the time (the start's clock, the
		 *  end's arrow), so it shares the field's hover and click target. */
		prefix?: Snippet;
		/** A muted note after the time, inside the field (the end's duration). */
		suffix?: Snippet;
	}

	let {
		Popover,
		value,
		onCommit,
		slots,
		hourCycle,
		locale,
		placeholder,
		label,
		disabled,
		scope,
		index,
		segmentClass,
		fallback,
		prefix,
		suffix,
	}: TimeFieldProps = $props();

	const popupShape = usePopupShape();
	const sizeClasses = useSize();
	const compact = $derived(sizeClasses.variant === 'compact');
	const listId = $props.id();
	// Every row's time takes the width of the longest one, so the durations
	// after it line up in one column. Digits are tabular, so the longest string
	// is the widest; its AM/PM twin is measured too, as the letters differ.
	const labels = $derived(slots.map((slot) => formatTime(slot.minutes, hourCycle, locale)));
	const widestLabels = $derived.by(() => {
		const longest = labels.reduce((a, b) => (b.length > a.length ? b : a), '');
		const twin = longest.replace(/AM|PM/, (m) => (m === 'AM' ? 'PM' : 'AM'));
		return twin === longest ? [longest] : [longest, twin];
	});
	let open = $state(false);
	let draft = $state<string | null>(null);
	let inputRef = $state<HTMLInputElement | null>(null);
	let segmentRef = $state<HTMLSpanElement | null>(null);
	let listRef = $state<HTMLDivElement | null>(null);
	useRegisterFluidHoverItem(
		() => scope.registerItem,
		() => index,
		() => segmentRef,
	);

	const hover = useFluidHover(
		() => listRef,
		() => ({ gapClick: true }),
	);

	const display = $derived(value === null ? '' : formatTime(value, hourCycle, locale));
	const text = $derived(draft ?? display);
	const selectedIndex = $derived(value === null ? -1 : slots.findIndex((s) => s.minutes === value));

	// Opening lands on the value, or on the slot nearest `fallback`.
	// The row an open lands on: the shown time, or the slot nearest the
	// fallback (now, or the start) when the field is empty.
	let openTarget: number | null = null;
	const openList = () => {
		if (disabled || open) return;
		open = true;
		const target = selectedIndex >= 0 ? selectedIndex : nearestSlotIndex(slots, fallback);
		openTarget = target >= 0 ? target : null;
		hover.setActiveIndex(target >= 0 ? target : null);
	};
	const closeList = () => {
		open = false;
		draft = null;
		hover.setActiveIndex(null);
	};

	// Center the lit row once the list is laid out, and keep a keyboard
	// move in view.
	const scrollToActive = (center: boolean) => {
		const list = listRef;
		if (!list) return false;
		// Opening centers the shown time (always marked selected), or the lit
		// row when nothing is picked yet; a keyboard move follows the lit row.
		const lit = list.querySelector<HTMLElement>('[data-fluid-hover-active]');
		const target = openTarget;
		const row = center
			? (list.querySelector<HTMLElement>('[aria-selected="true"]') ??
				(target !== null
					? list.querySelector<HTMLElement>(`[data-fluid-hover-index="${target}"]`)
					: null) ??
				lit)
			: lit;
		const viewport = list.closest<HTMLElement>('[data-slot=scroll-area-viewport]');
		if (!row || !viewport || viewport.clientHeight === 0) return false;
		const top = row.offsetTop;
		const bottom = top + row.offsetHeight;
		if (center) {
			viewport.scrollTop = top - viewport.clientHeight / 2 + row.offsetHeight / 2;
		} else if (top < viewport.scrollTop) {
			viewport.scrollTop = top - 4;
		} else if (bottom > viewport.scrollTop + viewport.clientHeight) {
			viewport.scrollTop = bottom - viewport.clientHeight + 4;
		}
		return true;
	};
	$effect(() => {
		if (open) hover.remeasure();
	});
	// The list opens on the shown time, centered. The popup can mount a few
	// frames after `open` (and the hover's "measured" flag can be left over
	// from the last open), so it retries each frame until the lit row is laid
	// out in its viewport, then stops: once per open.
	$effect(() => {
		if (!open) return;
		let id = 0;
		let tries = 0;
		const attempt = () => {
			if (scrollToActive(true) || ++tries > 30) return;
			id = requestAnimationFrame(attempt);
		};
		id = requestAnimationFrame(attempt);
		return () => cancelAnimationFrame(id);
	});

	// An end list starts one step after its start; a typed end at or before
	// the start is not a time it offers, so the draft is dropped instead.
	const floor = $derived(
		slots[0]?.duration !== undefined ? slots[0].minutes - slots[0].duration : -1,
	);
	const commitDraft = () => {
		if (draft === null) return;
		const parsed = parseTime(draft);
		if (parsed !== null && parsed > floor) onCommit(parsed);
		draft = null;
	};

	const onKeyDown = (e: KeyboardEvent) => {
		if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
			e.preventDefault();
			if (!open) {
				openList();
				return;
			}
			const dir = e.key === 'ArrowDown' ? 1 : -1;
			const next = Math.min(
				Math.max((hover.activeIndex ?? selectedIndex ?? 0) + dir, 0),
				slots.length - 1,
			);
			hover.setActiveIndex(next);
			draft = formatTime(slots[next].minutes, hourCycle, locale);
			requestAnimationFrame(() => scrollToActive(false));
			return;
		}
		if (e.key === 'Enter') {
			e.preventDefault();
			if (draft !== null && parseTime(draft) !== null) {
				commitDraft();
			} else if (hover.activeIndex !== null && slots[hover.activeIndex]) {
				onCommit(slots[hover.activeIndex].minutes);
			}
			closeList();
			return;
		}
		if (e.key === 'Escape') {
			if (open || draft !== null) {
				e.preventDefault();
				e.stopPropagation();
				closeList();
			}
		}
	};

	// Svelte: React's onChange skips an input event that leaves the value as it was (its value
	// tracker); the last value seen does the same here.
	let lastInput: string | null = null;
	const onInput = (e: Event & { currentTarget: HTMLInputElement }) => {
		const next = e.currentTarget.value;
		if (next === lastInput) return;
		lastInput = next;
		draft = next;
		if (!open) open = true;
		const parsed = parseTime(next);
		if (parsed !== null) {
			const i = nearestSlotIndex(slots, parsed);
			hover.setActiveIndex(i >= 0 ? i : null);
			requestAnimationFrame(() => scrollToActive(true));
		}
	};
	$effect.pre(() => {
		lastInput = text;
	});

	const activeId = $derived(
		hover.activeIndex !== null && open ? `${listId}-${hover.activeIndex}` : undefined,
	);
	const editing = $derived(open || draft !== null);
</script>

<!-- The field sizes through invisible copies in the same grid cell: its own
     text (or placeholder) and the list's longest times, so it fits any font
     and keeps one width whichever time is picked. -->
{#snippet field()}
	<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
	<span
		bind:this={segmentRef}
		data-slot="date-picker-time"
		class={cn(
			segmentClass,
			// Icon-to-text gap matches Button's, at both sizes.
			compact ? 'gap-1' : 'gap-1.5',
			'cursor-text has-[input:focus-visible]:ring-1 has-[input:focus-visible]:ring-[color:var(--focus-ring,#6B97FF)]',
			sizeClasses.field,
		)}
		onclick={() => inputRef?.focus()}
	>
		{@render prefix?.()}
		<span class="inline-grid">
			<span
				aria-hidden="true"
				class="invisible col-start-1 row-start-1 whitespace-pre tabular-nums"
			>
				{text || placeholder}
			</span>
			<!-- The field keeps the width of its longest time, so picking 1:00 or
			     12:30 never moves what follows it. -->
			{#each widestLabels as w (w)}
				<span
					aria-hidden="true"
					class="invisible col-start-1 row-start-1 whitespace-pre tabular-nums"
				>
					{w}
				</span>
			{/each}
			<!-- A text input's intrinsic width (~20ch) would size the grid cell;
			     size 1 drops it so the invisible text copy decides the width. -->
			<input
				bind:this={inputRef}
				type="text"
				inputmode="text"
				size={1}
				role="combobox"
				aria-label={label}
				aria-expanded={open}
				aria-controls={open ? listId : undefined}
				aria-activedescendant={activeId}
				aria-autocomplete="list"
				autocomplete="off"
				spellcheck={false}
				{disabled}
				{placeholder}
				value={text}
				class={cn(
					'col-start-1 row-start-1 w-full min-w-0 bg-transparent p-0 text-left tabular-nums text-inherit outline-none placeholder:text-muted-foreground',
					sizeClasses.field,
					// The field's shape radius would clip the text selection's corners;
					// the rounded focus ring belongs to the whole segment instead.
					'rounded-none',
				)}
				onfocus={(e) => {
					e.currentTarget.select();
					openList();
				}}
				onclick={openList}
				onblur={(e) => {
					if (listRef?.contains(e.relatedTarget as Node)) return;
					commitDraft();
					closeList();
				}}
				oninput={onInput}
				onkeydown={onKeyDown}
			/>
		</span>
		<!-- The note steps aside while the time is being edited, keeping its
		     space so the field doesn't shrink under the cursor. -->
		{#if suffix}
			<span data-editing={editing || undefined} class={cn('inline-flex', editing && 'invisible')}>
				{@render suffix()}
			</span>
		{/if}
	</span>
{/snippet}

<Popover
	{open}
	onOpenChange={(next) => (next ? openList() : (commitDraft(), closeList()))}
	kind="anchor"
	anchor={field}
	anchorRef={() => segmentRef}
	liveRef={scope.groupRef}
	align="start"
>
	<ScrollArea
		class={cn(popupScrollAreaClass, 'max-h-[min(240px,var(--popup-available-height,240px))]')}
		viewportClassName={cn(popupViewportClass, 'scroll-fade')}
	>
		<!-- Rows never take focus: the field keeps it while the list moves. -->
		<!-- svelte-ignore a11y_click_events_have_key_events, a11y_interactive_supports_focus -->
		<div
			bind:this={listRef}
			id={listId}
			role="listbox"
			aria-label={label}
			class={cn(
				'relative flex flex-col gap-0.5 p-1',
				slots.some((s) => s.duration !== undefined) ? 'min-w-[180px]' : 'min-w-[112px]',
			)}
			onmousedown={(e) => e.preventDefault()}
			{...hover.handlers}
		>
			<FluidHoverHighlight {hover} hidden={!open} class={popupShape.bg} />
			{#each slots as slot, i (slot.minutes)}
				<TimeRow
					id={`${listId}-${i}`}
					index={i}
					registerItem={hover.registerItem}
					label={labels[i]}
					widest={widestLabels}
					duration={slot.duration === undefined ? undefined : formatDuration(slot.duration)}
					selected={i === selectedIndex}
					active={i === hover.activeIndex}
					{compact}
					onPick={() => {
						onCommit(slot.minutes);
						closeList();
					}}
				/>
			{/each}
		</div>
	</ScrollArea>
</Popover>
