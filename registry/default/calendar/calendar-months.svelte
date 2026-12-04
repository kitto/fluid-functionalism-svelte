<!-- Ported from mickadesign/fluid-functionalism registry/default/calendar.tsx @ 6c7bfa59 (Months) -->
<script lang="ts">
	// ---------------------------------------------------------------------------
	// Months: the one fluid hover scope across every month on screen
	// ---------------------------------------------------------------------------
	import { untrack } from 'svelte';
	import {
		rangeContainsModifiers,
		useDayPicker,
		type MonthsProps,
	} from '#lib/day-picker/index.js';
	import { FluidHoverHighlight } from '#lib/components/ui/fluid-hover-highlight/index.js';
	import { useFluidHover, type ItemRect } from '#lib/hooks/use-fluid-hover.svelte.js';
	import { useKeyboardNavGate } from '#lib/hooks/use-keyboard-nav-gate.svelte.js';
	import { motion, presence, useReducedMotion } from '#lib/motion/index.js';
	import { POPUP_NAV_KEYS } from '#lib/popup/index.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { exitFallbackMs, spring } from '#lib/springs.js';
	import { cn } from '#lib/utils.js';
	import {
		INDEX_ATTR,
		INERT_ATTR,
		MONTH_GAP,
		addDays,
		dayNumber,
		isDisabledDay,
		setGridContext,
		sideStripMask,
		stackedStripMask,
		useCalendarContext,
		type GridContextValue,
	} from './calendar.js';
	import NavGroup from './nav-group.svelte';
	import WeekdayCell from './weekday-cell.svelte';

	let { class: className, style, children, ...props }: MonthsProps = $props();
	const cal = useCalendarContext();
	const dayPicker = useDayPicker();
	const shape = useShape();
	let containerRef = $state<HTMLDivElement | null>(null);
	const reduceMotion = $derived.by(useReducedMotion());

	const hover = useFluidHover(
		() => containerRef,
		() => ({ axis: 'xy', isItemDisabled: isDisabledDay }),
	);

	const months = $derived(dayPicker.months);
	const firstDay = $derived(months[0]?.weeks[0]?.days[0]?.date);
	const gridStart = $derived(firstDay ? dayNumber(firstDay) : 0);
	const monthKey = $derived(months[0] ? months[0].date.getTime() : 0);

	// A month change re-registers every day under new indices. The highlight
	// and the ring snap to where focus lands instead of gliding from the old
	// grid's geometry (the keyboard crossing a month boundary), and the grids
	// slide in the direction of travel.
	// Svelte: tracked in a pre effect, before the parts that read it update (upstream sets state
	// during render).
	let lastMonthKey = untrack(() => monthKey);
	let direction = $state(0);
	let snap = $state(false);
	$effect.pre(() => {
		const key = monthKey;
		if (key === lastMonthKey) return;
		direction = key > lastMonthKey ? 1 : -1;
		lastMonthKey = key;
		snap = true;
	});
	$effect(() => {
		if (!snap || !hover.isMeasured) return;
		const id = requestAnimationFrame(() => (snap = false));
		return () => cancelAnimationFrame(id);
	});

	// Keyboard focus ring: earned by navigation keys, or by focus arriving
	// with :focus-visible (Tab from outside). DayPicker's autoFocus is a
	// script focus, which Chrome marks focus-visible regardless, so the first
	// focus after mount only counts when the gate was seeded by a keyboard
	// trigger.
	const { keyboardNavRef, trackKeyboardNav } = useKeyboardNavGate(() => true);
	let autoFocusPending = untrack(() => cal.autoFocus);
	let focusedIndex = $state<number | null>(null);
	let inert = false;

	const handleMouseMove = (e: MouseEvent) => {
		if (focusedIndex !== null) focusedIndex = null;
		if (snap) snap = false;
		const target = e.target as Element;
		if (target.closest?.(`[${INERT_ATTR}]`)) {
			if (!inert) {
				inert = true;
				hover.handlers.onmouseleave();
			}
			return;
		}
		if (inert) {
			inert = false;
			hover.handlers.onmouseenter();
		}
		hover.handlers.onmousemove(e);
	};

	const handleFocus = (e: FocusEvent) => {
		const el = (e.target as HTMLElement).closest?.(`[${INDEX_ATTR}]`);
		if (!el) return;
		const idx = Number(el.getAttribute(INDEX_ATTR));
		hover.setActiveIndex(idx);
		const fromScript = autoFocusPending;
		autoFocusPending = false;
		const ring =
			keyboardNavRef.current || (!fromScript && (e.target as HTMLElement).matches(':focus-visible'));
		focusedIndex = ring ? idx : null;
	};

	const handleBlur = (e: FocusEvent) => {
		if ((e.currentTarget as HTMLElement).contains(e.relatedTarget as Node)) return;
		focusedIndex = null;
		hover.setActiveIndex(null);
	};

	// Side by side, a month change moves every grid by one month width plus
	// the gap. Measured from the first month (all months share one width).
	// Stacked, it moves every grid by the distance between the two month slots,
	// so the month leaving the lower slot and the same month arriving in the
	// upper one share a path, as side by side. Measured on the layout a change
	// starts from: the arriving month starts exactly where it was shown.
	// A single month slides the same way: out a full width while the next
	// comes in from the other side, so 1 and 2 months feel alike.
	const twoUp = $derived(cal.numberOfMonths > 1 && cal.orientation === 'horizontal');
	const stacked = $derived(cal.numberOfMonths > 1 && cal.orientation === 'vertical');
	const sideways = $derived(!stacked);
	let stride = $state<number | null>(null);
	$effect(() => {
		const container = containerRef;
		const side = sideways;
		const stack = stacked;
		if (!container) {
			stride = null;
			return;
		}
		const monthEls = container.querySelectorAll<HTMLElement>('[data-slot="calendar-month"]');
		const [first, second] = [monthEls[0], monthEls[1]];
		if (!first || (stack && !second)) return;
		const measure = () =>
			(stride = side ? first.offsetWidth + MONTH_GAP : second.offsetTop - first.offsetTop);
		measure();
		if (typeof ResizeObserver === 'undefined') return;
		const ro = new ResizeObserver(measure);
		ro.observe(first);
		if (second) ro.observe(second);
		return () => ro.disconnect();
	});

	// Filling their container, the day columns outgrow the cell size, so the
	// chevrons (one column each) read the measured column instead. Read off a
	// live cell each time: a month change swaps the cells out.
	$effect(() => {
		const container = containerRef;
		if (!container) return;
		// Week numbers and the month layout change the columns, not the box.
		void cal.showWeekNumber;
		void cal.numberOfMonths;
		void cal.orientation;
		if (!cal.fill) {
			container.style.setProperty('--calendar-col', 'var(--cell-size)');
			return;
		}
		const measure = () => {
			const cell = container.querySelector<HTMLElement>('[role="gridcell"]');
			if (!cell) return;
			// Fractional (offsetWidth rounds, which drifts across columns), in
			// layout pixels: the container's own ratio undoes a scaled ancestor.
			const box = container.getBoundingClientRect().width;
			const scale = box ? container.offsetWidth / box : 1;
			container.style.setProperty('--calendar-col', `${cell.getBoundingClientRect().width * scale}px`);
		};
		measure();
		if (typeof ResizeObserver === 'undefined') return;
		const ro = new ResizeObserver(measure);
		ro.observe(container);
		return () => ro.disconnect();
	});

	// While a range end is being picked, the band follows the lit day.
	const activeIndex = $derived(hover.activeIndex);
	const previewDate = $derived(
		cal.picking && activeIndex !== null && firstDay ? addDays(firstDay, activeIndex) : null,
	);
	const preview = $derived.by(() => {
		let previewEnd: number | null = null;
		let band: { from: number; to: number } | null = null;
		if (cal.mode === 'range' && cal.range?.from) {
			const from = dayNumber(cal.range.from);
			if (cal.picking) {
				if (previewDate && cal.range.from) {
					const a = cal.range.from < previewDate ? cal.range.from : previewDate;
					const b = cal.range.from < previewDate ? previewDate : cal.range.from;
					const blocked =
						cal.disabledMatchers.length > 0 &&
						rangeContainsModifiers({ from: a, to: b }, cal.disabledMatchers);
					if (!blocked) {
						previewEnd = dayNumber(previewDate);
						band = { from: Math.min(from, previewEnd), to: Math.max(from, previewEnd) };
					}
				}
			} else if (cal.range.to) {
				band = { from, to: dayNumber(cal.range.to) };
			}
		}
		return { previewEnd, band };
	});
	const previewEnd = $derived(preview.previewEnd);
	// Svelte: compared by its parts, so readers only update when the band moves.
	const bandFrom = $derived(preview.band?.from);
	const bandTo = $derived(preview.band?.to);
	const band = $derived(
		bandFrom === undefined || bandTo === undefined ? null : { from: bandFrom, to: bandTo },
	);

	const previewGlides = $derived(
		previewEnd !== null && !!cal.range?.from && previewEnd !== dayNumber(cal.range.from),
	);
	// Picking an end, a fresh hover session (the pointer coming back in) starts
	// the solid end opaque under the range start, so it slides out of the
	// first pick instead of fading in wherever the pointer lands.
	const pickStart = $derived<ItemRect | null>(
		previewGlides && cal.range?.from && hover.isMeasured
			? (hover.itemRects[dayNumber(cal.range.from) - gridStart] ?? null)
			: null,
	);
	// Whether the lit day is a filled one (the selected day, or a range end).
	const litDay = $derived(activeIndex !== null ? gridStart + activeIndex : null);
	const litFilled = $derived(
		litDay !== null &&
			(cal.mode === 'single'
				? cal.selectedDay === litDay
				: (!!cal.range?.from && dayNumber(cal.range.from) === litDay) ||
					(!!cal.range?.to && !cal.picking && dayNumber(cal.range.to) === litDay)),
	);

	// The pick that commits a range end hands the gliding fill to the chosen
	// day, which must take it in the same frame. Tracked during render: the
	// last proposed end is the day that was clicked (or entered) when picking
	// stops on a range whose ends include it; Escape restores another range.
	let pickTrack = untrack(() => ({ picking: cal.picking, end: previewEnd }));
	let committedEnd = $state<number | null>(null);
	$effect.pre(() => {
		const picking = cal.picking;
		const end = previewEnd;
		const range = cal.range;
		if (pickTrack.picking !== picking || (picking && pickTrack.end !== end)) {
			if (pickTrack.picking && !picking && pickTrack.end !== null && range?.to) {
				const ends = [dayNumber(range.from!), dayNumber(range.to)];
				if (ends.includes(pickTrack.end)) committedEnd = pickTrack.end;
			}
			pickTrack = { picking, end: picking ? end : null };
		}
	});
	// A new pick replacing a committed range leaves the old one as a ghost
	// that fades out on the moderate exit. Tracked during render, compared by
	// day numbers (the range's dates are new objects each render).
	const committed = $derived(
		cal.mode === 'range' && !cal.picking && cal.range?.from && cal.range.to
			? { from: dayNumber(cal.range.from), to: dayNumber(cal.range.to) }
			: null,
	);
	let lastCommitted = untrack(() => committed);
	let ghost = $state<GridContextValue['ghost']>(null);
	$effect.pre(() => {
		const next = committed;
		if (next?.from !== lastCommitted?.from || next?.to !== lastCommitted?.to) {
			if (lastCommitted && !next) {
				ghost = { ...lastCommitted, id: (untrack(() => ghost)?.id ?? 0) + 1 };
			}
			lastCommitted = next;
		}
	});
	$effect(() => {
		if (!ghost) return;
		const id = setTimeout(() => (ghost = null), exitFallbackMs(spring.moderate));
		return () => clearTimeout(id);
	});
	// Held down on a filled day, its ring goes solid; on an empty one, the
	// hover fill presses like a ghost Button. The press reads before the
	// click commits. The window listener catches a release outside the grid.
	let pressed = $state(false);
	$effect(() => {
		if (!pressed) return;
		const release = () => (pressed = false);
		window.addEventListener('mouseup', release);
		return () => window.removeEventListener('mouseup', release);
	});
	// The cell's usual color fades come back after the moment has passed.
	$effect(() => {
		if (committedEnd === null) return;
		const id = setTimeout(() => (committedEnd = null), exitFallbackMs(spring.moderate));
		return () => clearTimeout(id);
	});

	// The weekday row sticks while stacked months scroll, so the strip's clip
	// follows its bottom edge: a month sliding up leaves there, never behind it.
	let weekdayRowRef = $state<HTMLDivElement | null>(null);
	let stripRef = $state<HTMLDivElement | null>(null);
	$effect(() => {
		const row = weekdayRowRef;
		const strip = stripRef;
		if (!stacked || !row || !strip) return;
		// Not clamped: at rest the row's edge meets the strip's top (0), and the
		// mask hides the 16px gap below it down to the first caption row.
		const measure = () => {
			frame = 0;
			const top = row.getBoundingClientRect().bottom - strip.getBoundingClientRect().top;
			strip.style.setProperty('--strip-clip-top', `${top}px`);
		};
		// One read per frame, however many scroll events land in it.
		let frame = 0;
		const update = () => {
			if (!frame) frame = requestAnimationFrame(measure);
		};
		measure();
		// Capture catches whichever ancestor scrolls (a popover, a demo, the page).
		window.addEventListener('scroll', update, { capture: true, passive: true });
		window.addEventListener('resize', update);
		return () => {
			cancelAnimationFrame(frame);
			window.removeEventListener('scroll', update, { capture: true });
			window.removeEventListener('resize', update);
		};
	});

	const sharedRows = $derived(twoUp ? Math.max(...months.map((m) => m.weeks.length)) : null);

	setGridContext({
		get registerItem() {
			return hover.registerItem;
		},
		get gridStart() {
			return gridStart;
		},
		get band() {
			return band;
		},
		get previewEnd() {
			return previewEnd;
		},
		get direction() {
			return direction;
		},
		get reduceMotion() {
			return reduceMotion;
		},
		get stride() {
			return stride;
		},
		get stacked() {
			return stacked;
		},
		get sharedRows() {
			return sharedRows;
		},
		get committedEnd() {
			return committedEnd;
		},
		get ghost() {
			return ghost;
		},
	});

	const focusRect = $derived<ItemRect | null>(
		hover.isMeasured && focusedIndex !== null ? (hover.itemRects[focusedIndex] ?? null) : null,
	);
	const cellRadius = $derived(cal.pill ? 'rounded-full' : shape.bg);
</script>

<!-- The hover highlight, its inner ring over filled days, and the focus
     ring. Positioned against the months container either way: the stacked
     strip isn't a containing block, only a stacking layer. -->
{#snippet overlays()}
	<FluidHoverHighlight
		{hover}
		class={cn(
			'z-[1]',
			cellRadius,
			// Picking a range end, the highlight is the proposed end: the solid
			// fill glides to the pointer like the single-select highlight
			// instead of jumping from cell to cell. Its ring is the overlay's.
			previewGlides
				? 'bg-foreground'
				: cn(
						// Otherwise it's the hover fill, pressed like a ghost
						// Button: a surface 1px in with a same-color 1px spread at
						// rest, the spread collapsing on press so the fill shrinks
						// 1px per side and steps to the active token.
						'bg-transparent before:pointer-events-none before:absolute before:inset-px before:rounded-[inherit] before:bg-[var(--day-press)] before:transition-[box-shadow,background-color] before:[transition-duration:180ms,80ms] before:[transition-timing-function:cubic-bezier(0.23,1,0.32,1),ease]',
						pressed && !litFilled
							? '[--day-press:var(--active)] before:shadow-[0_0_0_0px_var(--day-press)] before:[transition-duration:80ms,80ms]'
							: '[--day-press:var(--hover)] before:shadow-[0_0_0_1px_var(--day-press)]',
					),
		)}
		from={pickStart}
		fadeIn={!pickStart}
		transition={snap ? false : undefined}
	/>
	<!-- The highlight sits under a filled start or end, so it brings an
	     inner ring on top (1px in, concentric radius) at 40%, gliding on
	     the same rect and spring, shown while the lit day is filled. The
	     proposed end is a lit filled day too, so the ring stays as it is
	     when the click commits it. Pressed, it goes solid. -->
	<FluidHoverHighlight
		{hover}
		class={cn(
			'z-[3] bg-transparent',
			cellRadius,
			'before:pointer-events-none before:absolute before:inset-px before:border before:border-background before:transition-opacity before:duration-80',
			cal.pill
				? 'before:rounded-full'
				: cal.sharp
					? 'before:rounded-none'
					: 'before:rounded-[7px]',
			!(litFilled || previewGlides)
				? 'before:opacity-0'
				: pressed
					? 'before:opacity-100'
					: 'before:opacity-40',
		)}
		from={pickStart}
		fadeIn={!pickStart}
		transition={snap ? false : undefined}
	/>
	{#if focusRect}
		{@const rect = focusRect}
		<div
			data-slot="calendar-focus-ring"
			class={cn(
				'pointer-events-none absolute left-0 top-0 z-[3] border border-[color:var(--focus-ring,#6B97FF)]',
				cal.pill ? 'rounded-full' : shape.focusRing,
			)}
			{@attach motion(() => ({
				initial: {
					opacity: 0,
					x: rect.left - 2,
					y: rect.top - 2,
					width: rect.width + 4,
					height: rect.height + 4,
				},
				animate: {
					opacity: 1,
					x: rect.left - 2,
					y: rect.top - 2,
					width: rect.width + 4,
					height: rect.height + 4,
				},
				transition: {
					...(snap || reduceMotion ? { duration: 0 } : spring.fast),
					opacity: { duration: 0.08 },
				},
			}))}
			out:presence={{ exit: { opacity: 0, transition: spring.fast.exit } }}
		></div>
	{/if}
{/snippet}

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
	bind:this={containerRef}
	data-slot="calendar-months"
	data-orientation={cal.numberOfMonths > 1 ? cal.orientation : undefined}
	class={cn(
		'relative isolate flex',
		// Stacked, the surface carries on to the sticky weekday row, which
		// must hide what scrolls under it.
		stacked ? 'flex-col gap-4 bg-inherit' : 'flex-row flex-wrap gap-x-6 gap-y-4',
		// With 2 months, the months sit in a masked strip (below): soft
		// edges side by side, a fade under the weekday row when stacked.
		cal.fill && 'w-full',
		className,
	)}
	style={`--calendar-col: var(--cell-size)${style ? `; ${style}` : ''}`}
	onkeydowncapture={(e) => {
		if (POPUP_NAV_KEYS.includes(e.key)) trackKeyboardNav(e);
	}}
	onmousedown={(e) => {
		keyboardNavRef.current = false;
		focusedIndex = null;
		if (e.button === 0) pressed = true;
	}}
	onmouseup={() => (pressed = false)}
	onmouseenter={() => {
		inert = false;
		hover.handlers.onmouseenter();
	}}
	onmousemove={handleMouseMove}
	onmouseleave={hover.handlers.onmouseleave}
	onclick={hover.handlers.onclick}
	onfocusin={handleFocus}
	onfocusout={handleBlur}
	{...props}
>
	<!-- Stacked, these draw inside the clipped strip (its clip makes its own
	     stacking layer), so the numbers stay above the solid preview end. -->
	<!-- The hover layers always draw inside the masked strip below (its
	     mask makes its own stacking layer), so numbers stay above fills.
	     The strip renders from the first frame: adding it later would
	     remount the months and strand the stride measurement. -->
	{#if stacked && months[0]}
		<div
			bind:this={weekdayRowRef}
			aria-hidden="true"
			{...{ [INERT_ATTR]: '' }}
			class="sticky top-0 z-[4] flex bg-inherit"
		>
			{#if cal.showWeekNumber}<span class="w-[calc(var(--cell-size)*0.75)] shrink-0"></span>{/if}
			{#each months[0].weeks[0].days as day (day.isoDate)}
				<WeekdayCell>
					{dayPicker.formatters.formatWeekdayName(day.date, day.dateLib.options, day.dateLib)}
				</WeekdayCell>
			{/each}
			<span class="sr-only">{dayPicker.labels.labelWeekNumberHeader?.()}</span>
		</div>
	{/if}
	{#if stacked && !cal.navHidden}
		<!-- Stacked, the chevrons float over the first caption row, outside the
		     masked strip (whose hole fades the sliding months under them), and
		     pass under the sticky weekday row when a short popup scrolls. -->
		<div
			{...{ [INERT_ATTR]: '' }}
			class="absolute right-0 top-[calc(var(--cell-size)*0.8_+_16px)] z-[3] flex h-[var(--cell-size)] items-center supports-[width:round(1px,1px)]:top-[calc(round(down,var(--cell-size)*0.8,1px)_+_16px)]"
		>
			<NavGroup buttons={['previous', 'next']} />
		</div>
	{/if}
	{#if stacked}
		<!-- Stacked, the strip's clip starts under the weekday row, so a
		     month sliding up leaves at its edge instead of passing behind it.
		     The box reaches 4px past the sides (so the mask never cuts a
		     focus ring), up through the gap to the weekday row and 24px
		     past the bottom for the fades, margins undone by padding. Only
		     the months take the pointer: the reach never covers what sits
		     below the calendar. -->
		<div
			bind:this={stripRef}
			class="pointer-events-none -mx-1 -mb-6 -mt-4 flex flex-col gap-4 px-1 pb-6 pt-4 [&>[data-slot=calendar-month]]:pointer-events-auto"
			style={`--strip-clip-top: 0px; ${stackedStripMask}`}
		>
			{@render overlays()}
			{@render children?.()}
		</div>
	{:else}
		<!-- Sideways (1 month or 2), the strip reaches 8px past the months
		     (and the bottom, for the focus ring), margins undone by padding. -->
		<div
			class={cn('-mx-2 -mb-2 flex flex-row gap-x-6 px-2 pb-2', cal.fill && 'min-w-0 flex-1')}
			style={sideStripMask}
		>
			{@render overlays()}
			{@render children?.()}
		</div>
	{/if}
</div>
