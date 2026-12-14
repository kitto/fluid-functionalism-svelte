<!-- Ported from mickadesign/fluid-functionalism app/docs/surfaces/page.tsx @ d26eb157 (SolutionAnnotations) -->
<script lang="ts">
	// Two blue callouts for the solution demo: one points at the dialog (surface-5)
	// and one at the role dropdown (surface-7). Each reports its target's *live*
	// background color — so the lift to a distinct surface reads straight off the
	// rendered pixels. Positions are measured (the dialog is fluid, not a fixed
	// canvas).
	// Svelte: the three elements come in as getters (React: refs).
	import { fontWeights } from '#lib/font-weight.js';
	import { ANNOTATION_ACCENT, SOLUTION_VALUES, buildArrowPath, rgbToHex } from './surfaces.js';

	let {
		container,
		dialog: dialogEl,
		dropdown: dropdownEl,
	}: {
		container: () => HTMLDivElement | null;
		dialog: () => HTMLDivElement | null;
		dropdown: () => HTMLDivElement | null;
	} = $props();

	const color = ANNOTATION_ACCENT;

	type Box = {
		left: number;
		top: number;
		right: number;
		bottom: number;
		w: number;
		h: number;
		hex: string;
	};
	let geo = $state<{ w: number; h: number; dialog: Box; dropdown: Box } | null>(null);

	$effect(() => {
		const c = container();
		const dlg = dialogEl();
		const dd = dropdownEl();
		if (!c || !dlg || !dd) return;
		const measure = () => {
			const cr = c.getBoundingClientRect();
			const rel = (el: HTMLDivElement): Box => {
				const r = el.getBoundingClientRect();
				return {
					left: r.left - cr.left,
					top: r.top - cr.top,
					right: r.right - cr.left,
					bottom: r.bottom - cr.top,
					w: r.width,
					h: r.height,
					hex: rgbToHex(getComputedStyle(el).backgroundColor),
				};
			};
			geo = { w: cr.width, h: cr.height, dialog: rel(dlg), dropdown: rel(dd) };
		};
		measure();
		const ro = new ResizeObserver(measure);
		ro.observe(c);
		ro.observe(dlg);
		ro.observe(dd);
		return () => ro.disconnect();
	});

	const callouts = $derived.by(() => {
		if (!geo) return [];
		// Dialog callout — label in the left margin, arrow into the dialog surface.
		const dlg = geo.dialog;
		const dEnd = { x: dlg.left + 12, y: dlg.top + dlg.h * 0.4 };
		const dLabelW = 72;
		const dialog = {
			key: 'dialog',
			title: 'Dialog',
			hex: dlg.hex,
			labelW: dLabelW,
			left: dlg.left - dLabelW - 16 + SOLUTION_VALUES.dialog.labelX,
			top: dEnd.y + 6 + SOLUTION_VALUES.dialog.labelY,
			path: buildArrowPath({ x: dlg.left - 16, y: dEnd.y + 26 }, dEnd, SOLUTION_VALUES.dialog),
		};

		// Role dropdown callout — label in the right margin, arrow into the menu.
		const dd = geo.dropdown;
		const mEnd = { x: dd.right - 2, y: dd.top + dd.h * 0.22 };
		const mLabelW = 92;
		const dropdown = {
			key: 'dropdown',
			title: 'Role dropdown',
			hex: dd.hex,
			labelW: mLabelW,
			left: geo.w - mLabelW - 4 + SOLUTION_VALUES.dropdown.labelX,
			top: mEnd.y + 10 + SOLUTION_VALUES.dropdown.labelY,
			path: buildArrowPath(
				{ x: geo.w - mLabelW - 4, y: mEnd.y + 24 },
				mEnd,
				SOLUTION_VALUES.dropdown,
			),
		};

		return [dialog, dropdown];
	});
</script>

{#if geo}
	<svg
		class="absolute inset-0 pointer-events-none"
		width={geo.w}
		height={geo.h}
		viewBox="0 0 {geo.w} {geo.h}"
		fill="none"
		aria-hidden="true"
	>
		<defs>
			<marker
				id="ff-solution-arrow"
				viewBox="0 0 12 12"
				markerWidth="12"
				markerHeight="12"
				refX="8.5"
				refY="6"
				orient="auto"
				markerUnits="userSpaceOnUse"
			>
				<path
					d="M3,2.5 L8.5,6 L3,9.5"
					fill="none"
					stroke="context-stroke"
					stroke-width={1.5}
					stroke-linecap="round"
					stroke-linejoin="round"
				/>
			</marker>
		</defs>
		{#each callouts as c (c.key)}
			<path
				d={c.path}
				style:stroke={color}
				stroke-width={1.5}
				stroke-linecap="round"
				fill="none"
				marker-end="url(#ff-solution-arrow)"
			/>
		{/each}
	</svg>
	{#each callouts as c (c.key)}
		<div
			class="absolute flex flex-col gap-0.5 items-start"
			style:left="{c.left}px"
			style:top="{c.top}px"
			style:width="{c.labelW}px"
		>
			<span
				class="text-site-caption text-foreground"
				style:font-variation-settings={fontWeights.semibold}
			>
				{c.title}
			</span>
			<span class="flex items-center gap-1.5">
				<span
					aria-hidden="true"
					class="w-2.5 h-2.5 rounded-[3px] border border-white/15 shrink-0"
					style:background-color={c.hex}
				></span>
				<span class="text-[11px] font-mono leading-3.5 text-muted-foreground">
					{c.hex}
				</span>
			</span>
		</div>
	{/each}
{/if}
