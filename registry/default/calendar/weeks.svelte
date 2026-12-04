<!-- Ported from mickadesign/fluid-functionalism registry/default/calendar.tsx @ 6c7bfa59 (Weeks, WeeksPanel) -->
<script lang="ts">
	/**
	 * The weeks of one month. Each month slides 10px in the direction of
	 * travel and crossfades with the grid it replaces; the box springs between
	 * 5- and 6-week heights from a measured offsetHeight (never "auto", which
	 * overshoots under a scaled ancestor). Reduced motion keeps the crossfade.
	 * Both panels share one grid cell, like the caption, so the incoming month
	 * is laid out (and its days measured) at the top while the old one fades.
	 *
	 * Svelte: AnimatePresence keeps the leaving panel as React last rendered it. DayPicker hands
	 * this part the new month's days in place of the old ones, so the leaving panel is a static
	 * copy of the old one, taken before the update: out of the hover scope, the tab order and the
	 * accessibility tree, as upstream's leaving panel is. The live panel then slides in with the
	 * new month.
	 */
	import { animate } from 'motion';
	import { untrack } from 'svelte';
	import { useDayPicker, type WeeksProps } from '#lib/day-picker/index.js';
	import { spring } from '#lib/springs.js';
	import { cn } from '#lib/utils.js';
	import {
		INERT_ATTR,
		INDEX_ATTR,
		shownElsewhere,
		slideVariants,
		useCalendarContext,
		useGridContext,
		useMonthContext,
	} from './calendar.js';
	import WeekdayCell from './weekday-cell.svelte';

	let { class: className, style, children }: WeeksProps = $props();
	const month = useMonthContext();
	const grid = useGridContext();
	const cal = useCalendarContext();
	const dayPicker = useDayPicker();

	let box = $state<HTMLDivElement | null>(null);
	let panel = $state<HTMLDivElement | null>(null);
	// The month the height was last taken from, and the height it settles on.
	let measured: { month: number; h: number } | null = null;
	let clip = $state(false);
	let heightAnimation: ReturnType<typeof animate> | undefined;

	// Only a month change springs. A resize within the same month (fonts and
	// cell sizes settling after mount, a container resize) snaps, so the
	// calendar never grows on first paint.
	// Svelte: the height is the box's own inline height, for upstream's motion value.
	const onHeight = (h: number, monthTime: number) => {
		const last = measured;
		measured = { month: monthTime, h };
		if (!box) return;
		if (!last || grid.reduceMotion || last.month === monthTime) {
			if (last?.month === monthTime && last.h === h) return;
			heightAnimation?.stop();
			box.style.height = `${h}px`;
			clip = false;
			return;
		}
		if (last.h === h) return;
		clip = true;
		heightAnimation?.stop();
		heightAnimation = animate(box, { height: h }, { ...spring.moderate });
		void heightAnimation.then(() => {
			clip = false;
		});
	};

	const key = $derived(month ? month.calendarMonth.date.getTime() : 0);
	const offset = $derived(grid.reduceMotion ? 0 : 10);
	const variants = $derived(
		slideVariants(offset, grid.stride, grid.stacked ? 'y' : 'x', cal.numberOfMonths === 1),
	);

	// Side by side, the weekday row travels with its days, so a slide moves
	// each month as one block instead of sliding days under fixed labels. Known
	// before the stride is measured, so the row is there on the first paint.
	const side = $derived(!grid.stacked);
	const firstWeek = $derived(month?.calendarMonth.weeks[0]?.days ?? []);

	$effect(() => {
		const el = panel;
		const monthTime = key;
		if (!el) return;
		untrack(() => onHeight(el.offsetHeight, monthTime));
		if (typeof ResizeObserver === 'undefined') return;
		const ro = new ResizeObserver(() => onHeight(el.offsetHeight, monthTime));
		ro.observe(el);
		return () => ro.disconnect();
	});

	// The panels sliding out: static copies of the live panel, each with its month.
	type Leaving = { key: number; el: HTMLElement; controls: ReturnType<typeof animate> };
	let leaving: Leaving[] = [];

	/** The opacity and offset an element is drawn at now, read off its computed style. */
	function currentPose(el: HTMLElement) {
		const cs = getComputedStyle(el);
		const matrix =
			typeof DOMMatrixReadOnly === 'undefined' || cs.transform === 'none' || !cs.transform
				? { m41: 0, m42: 0 }
				: new DOMMatrixReadOnly(cs.transform);
		const opacity = Number.parseFloat(cs.opacity);
		return { opacity: Number.isNaN(opacity) ? 1 : opacity, x: matrix.m41, y: matrix.m42 };
	}

	/** Copies the panel as it shows `monthTime` and slides the copy out. */
	function leave(monthTime: number) {
		const live = panel;
		if (!live) return;
		const copy = live.cloneNode(true) as HTMLElement;
		// Out of the accessibility tree, the tab order, the hover scope and the pointer's way.
		copy.setAttribute('aria-hidden', 'true');
		copy.classList.add('pointer-events-none');
		copy.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
		copy.querySelectorAll(`[${INDEX_ATTR}]`).forEach((el) => el.removeAttribute(INDEX_ATTR));
		copy.querySelectorAll('button').forEach((el) => el.setAttribute('tabindex', '-1'));
		if (shownElsewhere(dayPicker.months, monthTime, false, grid.stride)) {
			copy.classList.add('invisible');
		}
		live.before(copy);
		const exit = variants.exit(grid.direction);
		const { transition, ...target } = exit;
		const controls = animate(copy, target, transition);
		const entry: Leaving = { key: monthTime, el: copy, controls };
		leaving.push(entry);
		void controls.then(() => {
			// AnimatePresence drops the exited panel in a React commit two frames after its exit
			// settles; the copy stays (at its exit pose) for the same two frames.
			requestAnimationFrame(() =>
				requestAnimationFrame(() => {
					copy.remove();
					leaving = leaving.filter((l) => l !== entry);
				}),
			);
		});
	}

	// A month change: the old panel's copy slides out (taken before the DOM updates), then the
	// live panel slides in with the new month. AnimatePresence initial={false}: the first month
	// shows without an entrance.
	let lastKey = untrack(() => key);
	let entering: ReturnType<typeof animate> | undefined;
	$effect.pre(() => {
		const next = key;
		if (next === lastKey) return;
		const prev = lastKey;
		lastKey = next;
		untrack(() => {
			// A month coming back while its copy is still sliding out turns around from where the
			// copy is, as AnimatePresence brings a leaving child back.
			const returning = leaving.find((l) => l.key === next);
			let from: { opacity: number; x: number; y: number } | null = null;
			if (returning) {
				from = currentPose(returning.el);
				returning.controls.stop();
				returning.el.remove();
				leaving = leaving.filter((l) => l !== returning);
			}
			entering?.stop();
			leave(prev);
			const enter = variants.enter(grid.direction);
			const start = from ?? {
				opacity: enter.opacity,
				x: 'x' in enter ? enter.x : 0,
				y: 'y' in enter ? enter.y : 0,
			};
			const { transition, ...center } = variants.center;
			if (!panel) return;
			const el = panel;
			el.style.opacity = String(start.opacity);
			el.style.transform = `translateX(${start.x}px) translateY(${start.y}px)`;
			entering = animate(
				el,
				{
					opacity: [start.opacity, center.opacity],
					x: [start.x, center.x],
					y: [start.y, center.y],
				},
				transition,
			);
		});
	});

	$effect(() => {
		return () => {
			entering?.stop();
			heightAnimation?.stop();
			for (const l of leaving) {
				l.controls.stop();
				l.el.remove();
			}
			leaving = [];
		};
	});
</script>

<!-- Clipped while the height springs, so a taller month leaving sideways
     never spills below. Stacked months travel a whole slot vertically
     through this box: a clip would slice them flat, so the strip's soft
     mask is their only edge. -->
<div
	bind:this={box}
	data-slot="calendar-weeks"
	class={cn('relative grid', clip && !grid.stacked && '[overflow-y:clip]')}
>
	<div
		bind:this={panel}
		role="rowgroup"
		class={cn('col-start-1 row-start-1 flex flex-col self-start', className)}
		{style}
	>
		{#if side}
			<!-- The grid's column headers, as DayPicker's own row would give. -->
			<div role="row" {...{ [INERT_ATTR]: '' }} class="flex">
				{#if cal.showWeekNumber}
					<span
						role="columnheader"
						aria-label={dayPicker.labels.labelWeekNumberHeader?.()}
						class="w-[calc(var(--cell-size)*0.75)] shrink-0"
					></span>
				{/if}
				{#each firstWeek as day (day.isoDate)}
					<WeekdayCell
						label={dayPicker.labels.labelWeekday(day.date, day.dateLib.options, day.dateLib)}
					>
						{dayPicker.formatters.formatWeekdayName(day.date, day.dateLib.options, day.dateLib)}
					</WeekdayCell>
				{/each}
			</div>
		{/if}
		{#if side && grid.sharedRows !== null && !cal.fill}
			<!-- Every month takes the taller month's height, so neither resizes
			     in the middle of a sideways slide. -->
			<div class="flex flex-col" style={`min-height: calc(var(--cell-size) * ${grid.sharedRows})`}>
				{@render children?.()}
			</div>
		{:else}
			{@render children?.()}
		{/if}
	</div>
</div>
