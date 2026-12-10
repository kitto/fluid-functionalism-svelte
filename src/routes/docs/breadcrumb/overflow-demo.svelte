<!-- Ported from mickadesign/fluid-functionalism app/docs/breadcrumb/page.tsx @ d26eb157 (OverflowDemo) -->
<script lang="ts">
	import {
		Breadcrumb,
		BreadcrumbItem,
		BreadcrumbLink,
		BreadcrumbList,
		BreadcrumbPage,
		useBreadcrumbCollapse,
	} from '#lib/components/ui/breadcrumb/index.js';
	import EllipsisMenu from '#lib/docs/playgrounds/ellipsis-menu.svelte';
	import { OVERFLOW_STEPS, stay } from './demo.js';

	let width = $state(340);
	const collapse = useBreadcrumbCollapse(() => ({ count: OVERFLOW_STEPS.length + 1 }));
	const shown = $derived(OVERFLOW_STEPS.filter((_, i) => i === 0 || i > collapse.hidden));
	let drag: { x: number; width: number } | null = null;
</script>

<div class="flex w-full flex-col items-center gap-2">
	<!-- A frame you resize from its right edge: the trail hides and brings
	     back steps as its width changes. -->
	<div
		style:width="{width}px"
		class="relative max-w-full rounded-lg border border-dashed border-border px-2 py-1"
	>
		<Breadcrumb>
			<BreadcrumbList {@attach collapse.listRef}>
				{#each shown as label, i (label)}
					<BreadcrumbItem>
						<BreadcrumbLink href="#" onclick={stay}>{label}</BreadcrumbLink>
					</BreadcrumbItem>
					{#if i === 0 && collapse.hidden > 0}
						<BreadcrumbItem>
							<EllipsisMenu hidden={OVERFLOW_STEPS.slice(1, collapse.hidden + 1)} />
						</BreadcrumbItem>
					{/if}
				{/each}
				<BreadcrumbItem>
					<BreadcrumbPage>Roadmap.md</BreadcrumbPage>
				</BreadcrumbItem>
			</BreadcrumbList>
		</Breadcrumb>
		<!-- A focusable separator with a value is a window splitter, an interactive widget in ARIA;
		     Svelte's check counts every separator as static. -->
		<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
		<div
			role="separator"
			aria-orientation="vertical"
			aria-label="Resize"
			aria-valuemin={200}
			aria-valuemax={560}
			aria-valuenow={width}
			tabindex={0}
			onkeydown={(e) => {
				if (e.key === 'ArrowLeft') width = Math.max(200, width - 20);
				if (e.key === 'ArrowRight') width = Math.min(560, width + 20);
			}}
			onpointerdown={(e) => {
				e.currentTarget.setPointerCapture(e.pointerId);
				drag = { x: e.clientX, width };
			}}
			onpointermove={(e) => {
				if (!drag) return;
				const next = drag.width + (e.clientX - drag.x) * 2;
				width = Math.min(560, Math.max(200, next));
			}}
			onpointerup={() => {
				drag = null;
			}}
			class="absolute top-1/2 -right-1.5 flex h-8 w-3 -translate-y-1/2 cursor-ew-resize touch-none items-center justify-center rounded-full bg-background outline-none focus-visible:ring-1 focus-visible:ring-[color:var(--focus-ring,#6B97FF)]"
		>
			<span class="h-5 w-1 rounded-full bg-muted-foreground"></span>
		</div>
	</div>
	<p class="text-[12px] text-muted-foreground">Drag the edge to resize</p>
</div>
