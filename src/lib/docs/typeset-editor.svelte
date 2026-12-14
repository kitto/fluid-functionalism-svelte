<!-- Ported from mickadesign/fluid-functionalism lib/docs/typeset-sample.tsx @ d26eb157 (TypesetEditor, useInverseTheme) -->
<script lang="ts">
	/** An editable `.typeset` document, like a Notion page: no source pane,
	 *  markdown shortcuts format in place. It follows the page's size step (S).
	 *  Svelte: Tiptap's own Editor (@tiptap/core), mounted on the client; the
	 *  static copy covers the prerendered page, as upstream's covers SSR. */
	import { onMount } from 'svelte';
	import { Editor } from '@tiptap/core';
	import { cn } from '#lib/utils.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { useSizeVariant } from '#lib/size-context/index.js';
	import { useThemeContext } from '#lib/site/theme-context.svelte.js';
	import { Switch } from '#lib/components/ui/switch/index.js';
	import { Tooltip } from '#lib/components/ui/tooltip/index.js';
	import {
		EXTENSIONS,
		INSPECT_BAND,
		INSPECT_LINE,
		INSPECT_TONES,
		PLACEHOLDER,
		distance,
		editorPropsFor,
		measureBlocks,
		parseSample,
		pxLabel,
		spacingOf,
		type Box,
		type InspectMark,
	} from './typeset-sample.js';
	import TypesetStatic from './typeset-static.svelte';

	let { content, label }: { content: (site: string) => string; label: string } = $props();

	const shape = useShape();
	const sizeVariant = useSizeVariant();
	const typesetClassName = $derived(sizeVariant() === 'compact' ? 'typeset-compact' : undefined);
	const theme = useThemeContext();

	/** The theme opposite the page's. The tooltip inverts the page
	 *  (bg-foreground), so its readout sits in that theme's scope, the way the
	 *  forced-theme previews do: muted there is the muted made for that surface. */
	let osDark = $state(false);
	$effect(() => {
		const mq = window.matchMedia('(prefers-color-scheme: dark)');
		const sync = () => (osDark = mq.matches);
		sync();
		mq.addEventListener('change', sync);
		return () => mq.removeEventListener('change', sync);
	});
	const inverse = $derived(
		theme.theme === 'dark' || (theme.theme === 'system' && osDark) ? 'light' : 'dark',
	);

	let inspect = $state(false);
	let marks = $state.raw<InspectMark[]>([]);
	let hovered = $state<number | null>(null);
	let frameRef = $state<HTMLDivElement | null>(null);
	let mountRef = $state<HTMLDivElement | null>(null);
	let editor = $state.raw<Editor | null>(null);

	onMount(() => {
		if (!mountRef) return;
		const instance = new Editor({
			element: mountRef,
			extensions: EXTENSIONS,
			content: content(location.origin),
			editorProps: editorPropsFor(label),
		});
		editor = instance;
		return () => {
			editor = null;
			instance.destroy();
		};
	});

	// Re-measure on every edit, resize, and change of step.
	$effect.pre(() => {
		const frame = frameRef;
		const ed = editor;
		void typesetClassName;
		if (!inspect || !frame || !ed) return;
		const measure = () => (marks = measureBlocks(frame));
		measure();
		const ro = new ResizeObserver(measure);
		ro.observe(frame);
		ed.on('update', measure);
		return () => {
			ro.disconnect();
			ed.off('update', measure);
		};
	});

	// The block under the pointer, or the nearest one from a gap.
	function pick(e: PointerEvent) {
		const frame = frameRef;
		if (!inspect || !frame || marks.length === 0) return;
		const base = frame.getBoundingClientRect();
		const x = e.clientX - base.left;
		const y = e.clientY - base.top;
		let best = 0;
		marks.forEach((m, i) => {
			if (distance(x, y, m.box) < distance(x, y, marks[best].box)) best = i;
		});
		if (hovered !== best) hovered = best;
	}

	const mark = $derived(inspect && hovered !== null ? marks[hovered] : undefined);
	const spacing = $derived(mark && frameRef ? spacingOf(mark.el, frameRef) : []);

	// A click in the page margin lands at the end of the document, as in Notion.
	function focusEnd(e: MouseEvent) {
		if (!editor || (e.target as HTMLElement).closest('.ProseMirror')) return;
		e.preventDefault();
		editor.commands.focus('end');
	}

	const boxStyle = (b: Box) =>
		`top: ${b.top}px; left: ${b.left}px; width: ${b.width}px; height: ${b.height}px;`;
</script>

{#snippet readout()}
	{#if mark}
		<div
			class={cn(
				inverse,
				'grid grid-cols-[auto_auto] gap-x-4 font-mono text-[11px] leading-4 tabular-nums',
			)}
		>
			<span class="text-muted-foreground">Font size</span>
			<span class="text-right">{pxLabel(mark.fontSize)}</span>
			<span class="text-muted-foreground">Line height</span>
			<span class="text-right">{pxLabel(mark.lineHeight)}</span>
			{#each spacing as sp, i (i)}
				<span class="mt-1.5 text-muted-foreground">{sp.kind}</span>
				<span class="mt-1.5 text-right">{pxLabel(sp.value)}</span>
				<span class="col-span-2 text-muted-foreground">
					{sp.owner}{sp.rule ? ` · ${sp.rule}` : ''}
				</span>
			{/each}
		</div>
	{/if}
{/snippet}

<div
	class={cn(
		'flex w-full flex-col overflow-hidden border border-border/60 transition-[border-color] duration-150 ease-out focus-within:border-foreground/40',
		shape.container,
	)}
>
	<div class="flex items-center justify-between gap-3 border-b border-border/60 py-1.5 pl-4 pr-2">
		<p class="hidden min-w-0 text-site-caption text-muted-foreground sm:block">
			Type <code>#</code> for a heading, <code>-</code> for a list, <code>[]</code> for a to-do,
			<code>&gt;</code> for a quote.
		</p>
		<div class="ml-auto flex shrink-0 items-center gap-1">
			<Switch
				label="Inspect"
				checked={inspect}
				onToggle={() => {
					inspect = !inspect;
					hovered = null;
				}}
				class="h-8 px-2 rounded-md"
			/>
		</div>
	</div>
	<div
		role="presentation"
		onmousedown={focusEnd}
		class="cursor-text bg-background px-5 py-6 sm:px-8 sm:py-8"
	>
		<div
			bind:this={frameRef}
			role="presentation"
			onpointermove={pick}
			onpointerleave={() => (hovered = null)}
			class="relative w-full text-foreground"
		>
			<!-- The bands paint under the text (the editor root is positioned
			     and comes later). None of the overlay takes the pointer. -->
			{#if mark}
				<div
					aria-hidden="true"
					class="pointer-events-none absolute"
					style="{boxStyle(
						mark.content,
					)} background-image: repeating-linear-gradient(to bottom, {INSPECT_BAND} 0 {mark.lineHeight}px, transparent {mark.lineHeight}px {mark.lineHeight *
						2}px); outline: 1px solid {INSPECT_LINE};"
				></div>
			{/if}
			{#each spacing as sp, i (i)}
				<div
					aria-hidden="true"
					class="pointer-events-none absolute flex items-center justify-center"
					style="{boxStyle(sp.band)} background: {INSPECT_TONES[sp.tone]
						.fill}; outline: 1px dashed {INSPECT_TONES[sp.tone].line}; outline-offset: -1px;"
				>
					<span
						class="font-mono text-[9px] leading-none text-foreground"
						style:font-variation-settings={fontWeights.semibold}
					>
						{Math.round(sp.value * 10) / 10}
					</span>
				</div>
			{/each}
			<div class={cn('typeset', typesetClassName, PLACEHOLDER)}>
				<div bind:this={mountRef}></div>
				{#if !editor}
					<!-- Our own constant sample, never user input. -->
					<div class="tiptap ProseMirror"><TypesetStatic nodes={parseSample(content(''))} /></div>
				{/if}
			</div>
			{#if mark}
				<Tooltip
					forceOpen
					side="top"
					sideOffset={8}
					content={readout}
					class="!px-3 !py-2.5 max-w-[300px]"
				>
					{#snippet children(tooltipProps)}
						<div
							{...tooltipProps}
							aria-hidden="true"
							class="pointer-events-none absolute"
							style={boxStyle(mark.content)}
						></div>
					{/snippet}
				</Tooltip>
			{/if}
		</div>
	</div>
</div>
