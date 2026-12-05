<!-- Ported from mickadesign/fluid-functionalism app/docs/surfaces/page.tsx @ 033f95e7 (ProblemDemo, StaticRoleItem, ProblemAnnotations) -->
<script lang="ts">
	// The problem — annotated invite dialog whose role picker collapses.
	import { cn } from '#lib/utils.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { usePopupShape, useShape } from '#lib/shape-context/index.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { surfaceClasses } from '#lib/surface-classes.js';
	import DarkPreview from './dark-preview.svelte';
	import InviteDialogShell from './invite-dialog-shell.svelte';
	import { ANNOTATIONS, ARROW_VALUES, ROLES, buildArrowPath, demoRadius } from './surfaces.js';
	import { PROBLEM_CODE } from './code.js';

	const shape = useShape();
	// Rows inside a menu follow the popup shape, matching the capped panel.
	const popupShape = usePopupShape();
	const radius = $derived(demoRadius(shape.variant));
	const icons = useIcons();
	const CheckIcon = $derived(icons.check);
</script>

<!-- A presentational role row (no Dropdown context) so the broken menu can be
     hard-coded to the dialog's own surface and visibly melt into it. -->
{#snippet staticRoleItem(role: (typeof ROLES)[number], checked: boolean)}
	{@const Icon = icons[role.icon]}
	<div
		class={cn(
			'group relative flex items-start gap-3 px-3 py-2.5 cursor-pointer transition-colors duration-80',
			popupShape.item,
			checked ? 'bg-active' : 'hover:bg-hover',
		)}
	>
		<Icon
			size={18}
			strokeWidth={checked ? 2 : 1.5}
			class={cn(
				'shrink-0 mt-0.5 transition-colors duration-80',
				checked ? 'text-foreground' : 'text-muted-foreground group-hover:text-foreground',
			)}
		/>
		<div class="flex flex-col gap-0.5 min-w-0 flex-1">
			<span
				class={cn(
					'text-site-body transition-colors duration-80',
					checked ? 'text-foreground' : 'text-muted-foreground group-hover:text-foreground',
				)}
				style:font-variation-settings={checked ? fontWeights.semibold : fontWeights.normal}
			>
				{role.label}
			</span>
			<span class="text-site-caption text-muted-foreground">
				{role.description}
			</span>
		</div>
		{#if checked}
			<CheckIcon size={16} strokeWidth={2} class="text-foreground shrink-0 mt-0.5" />
		{/if}
	</div>
{/snippet}

{#snippet brokenMenu()}
	<!-- ❌ Same elevation shadow as a real dropdown, but the
	     background is hard-coded to the dialog's own level.
	     surface-5 on surface-5: the shadow gives a faint edge, yet
	     the body melts straight into the dialog. -->
	<div class={cn('-mt-px p-1 flex flex-col', radius.menu, surfaceClasses(5, 3))}>
		{#each ROLES as role, i (role.label)}
			{@render staticRoleItem(role, i === 1)}
		{/each}
	</div>
{/snippet}

<DarkPreview code={PROBLEM_CODE} padding="none">
	<div class="w-full overflow-x-auto">
		<div class="relative mx-auto w-[600px] h-[640px] shrink-0">
			<!-- Page background — true surface-1, no scrim so the pointed
			     colors read at their exact hex values. -->
			<div class="absolute inset-0 bg-background" aria-hidden="true"></div>

			<!-- The dialog (surface-5), centered -->
			<InviteDialogShell
				class="absolute left-1/2 -translate-x-1/2 top-8 w-[320px] p-6 flex flex-col gap-5"
				menu={brokenMenu}
			/>

			<svg
				class="absolute inset-0 pointer-events-none"
				width={600}
				height={640}
				viewBox="0 0 600 640"
				fill="none"
				aria-hidden="true"
			>
				<defs>
					<!-- Open line chevron (two strokes) instead of a filled triangle. -->
					<marker
						id="ff-annotation-arrow"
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
				{#each ANNOTATIONS as a (a.key)}
					<path
						d={buildArrowPath(a.start, a.end, ARROW_VALUES[a.key])}
						style:stroke={a.color}
						stroke-width={1.5}
						stroke-linecap="round"
						fill="none"
						marker-end="url(#ff-annotation-arrow)"
					/>
				{/each}
			</svg>
			{#each ANNOTATIONS as a (a.title)}
				<div
					class={cn(
						'absolute flex flex-col gap-0.5',
						a.label.align === 'right' ? 'items-end text-right' : 'items-start',
					)}
					style:left="{a.label.left + ARROW_VALUES[a.key].labelX}px"
					style:top="{a.label.top + ARROW_VALUES[a.key].labelY}px"
					style:width="150px"
				>
					<span
						class="text-site-caption text-foreground"
						style:font-variation-settings={fontWeights.semibold}
					>
						{a.title}
					</span>
					<span class="flex items-center gap-1.5">
						<span
							aria-hidden="true"
							class="w-2.5 h-2.5 rounded-[3px] border border-white/15 shrink-0"
							style:background-color={a.swatch}
						></span>
						<span class="text-[11px] font-mono leading-3.5 text-muted-foreground">
							{a.hex}
						</span>
					</span>
				</div>
			{/each}
		</div>
	</div>
</DarkPreview>
