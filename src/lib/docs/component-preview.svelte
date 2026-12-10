<!-- Ported from mickadesign/fluid-functionalism lib/docs/ComponentPreview.tsx @ d26eb157 (ComponentPreview) -->
<script lang="ts">
	// Svelte: the code is colored at build time (the docs layout's server load runs Shiki
	// and hands the tokens down by context), not in a worker once the reader goes for the Code
	// tab. A sample with no build-time colors shows as plain text. The Inspect overlay, the
	// expand button and the header tooltips are left out of version 1.
	import type { Snippet } from 'svelte';
	import { fontWeights } from '#lib/font-weight.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { useIcon } from '#lib/icon-context/index.js';
	import { Tabs, TabsItem } from '#lib/components/ui/tabs/index.js';
	import { useHighlighted } from '#lib/docs/highlighted.js';
	import HighlightedCode from '#lib/docs/highlighted-code.svelte';

	export interface PlaybackButton {
		icon: Snippet;
		tooltip: string;
		onClick: () => void;
	}

	interface ComponentPreviewProps {
		title?: string;
		/** Source snippet for the Code tab. Optional for hideHeader previews,
		 *  which have no tab bar to reach it from. */
		code?: string;
		/** Legacy replay callback */
		onReplay?: () => void;
		/** Custom playback button (overrides onReplay) */
		playbackButton?: PlaybackButton;
		/** Padding around the preview content. Use "compact" when the demo
		 *  is a self-contained block that already supplies its own breathing
		 *  room (dialogs, full-bleed cards). "default" narrows its sides to
		 *  16px on phones; "responsive" is compact there on every side — for big
		 *  demos that feel cramped on phones.
		 *  "none" removes the padding entirely so the demo bleeds to the
		 *  preview frame (full-width tables, scroll areas).
		 *  Defaults to "default". */
		padding?: 'default' | 'compact' | 'responsive' | 'none';
		/** Override the minimum height of the preview area. Accepts any Tailwind
		 *  min-height class (e.g. `min-h-[280px]`). Defaults to `min-h-[120px]`.
		 *  Useful when a demo opens floating UI (popovers, dropdowns) that needs
		 *  vertical room. */
		minHeightClass?: string;
		/** Vertical alignment of the preview content. Defaults to "center".
		 *  "top" suits content that grows downward — an accordion opening a panel
		 *  shouldn't shift the rows above it. */
		align?: 'top' | 'center' | 'bottom';
		/** Drop the Preview/Code header entirely — the frame shows just
		 *  the live demo. For gallery-style rows (the Layouts variants) where the
		 *  chrome would repeat three times for one code sample. */
		hideHeader?: boolean;
		/** Centered label rendered under the frame — the gallery rows' captions. */
		caption?: string;
		/** No Preview / Code tabs: the demo hands its code out its own way (a
		 *  playground's Get code). */
		hideTabs?: boolean;
		children: Snippet;
	}

	let {
		title,
		code,
		onReplay,
		playbackButton,
		padding = 'default',
		minHeightClass = 'min-h-[120px]',
		align = 'center',
		hideHeader = false,
		caption,
		hideTabs = false,
		children,
	}: ComponentPreviewProps = $props();

	let tab = $state(0);
	const shape = useShape();
	const replayIcon = useIcon('rotate-ccw');
	const ReplayIcon = $derived(replayIcon());
	const showButton = $derived(!!playbackButton || !!onReplay);
	const highlighted = useHighlighted();
	const colors = $derived(highlighted(code));
</script>

{#snippet frame()}
	<div
		data-component-preview=""
		data-keyboard-scope=""
		class="relative isolate flex flex-col gap-0 w-full border border-border/60 transition-[border-color] duration-150 ease-out focus-within:border-foreground/40 {shape.container}"
	>
		<!-- Tab bar — min-height reserves the playback button's height (h-10 + pt-3)
		     so the header doesn't shift when the button mounts/unmounts. A hairline
		     along the bottom separates it from the preview/code below. -->
		{#if !hideHeader}
			<div
				class="relative z-[70] flex items-center gap-0 px-3 py-3 min-h-[52px] border-b border-border/60 bg-background"
				style:border-top-left-radius="inherit"
				style:border-top-right-radius="inherit"
			>
				{#if title}
					<span
						class="px-4 py-2.5 text-site-body text-foreground mr-auto"
						style:font-variation-settings={fontWeights.semibold}
					>
						{title}
					</span>
				{/if}
				{#if !hideTabs}
					<Tabs selectedIndex={tab} onSelect={(i) => (tab = i)}>
						<TabsItem index={0} label="Preview" />
						<TabsItem index={1} label="Code" />
					</Tabs>
				{/if}
				<div class="ml-auto flex items-center gap-1">
					{#if showButton}
						<button
							type="button"
							onclick={playbackButton?.onClick ?? onReplay}
							class="w-10 h-10 flex items-center justify-center {shape.button} text-muted-foreground hover:text-foreground hover:bg-hover transition-colors duration-100 cursor-pointer outline-none focus-visible:ring-1 focus-visible:ring-[color:var(--focus-ring,#6B97FF)]"
							aria-label={playbackButton?.tooltip ?? 'Replay animation'}
						>
							{#if playbackButton}
								{@render playbackButton.icon()}
							{:else}
								<ReplayIcon size={16} strokeWidth={1.5} />
							{/if}
						</button>
					{/if}
				</div>
			</div>
		{/if}

		<!-- Content. Wrapped so its rectangular bottom corners get clipped
		     to the outer container's rounded shape. -->
		<div
			class="overflow-hidden"
			style:border-radius={hideHeader ? 'inherit' : undefined}
			style:border-bottom-left-radius={hideHeader ? undefined : 'inherit'}
			style:border-bottom-right-radius={hideHeader ? undefined : 'inherit'}
		>
			{#if tab === 0}
				<div
					data-preview-stage=""
					tabindex="-1"
					class="relative flex outline-none {align === 'bottom'
						? 'items-end'
						: align === 'top'
							? 'items-start'
							: 'items-center'} justify-center {minHeightClass} bg-background {padding === 'none'
						? ''
						: padding === 'compact'
							? 'px-4 py-4'
							: padding === 'responsive'
								? 'px-4 py-4 sm:px-8 sm:py-12'
								: 'px-4 py-12 sm:px-8'}"
				>
					{@render children()}
				</div>
			{:else if colors !== undefined}
				<div
					class="overflow-auto text-site-body [&_pre]:m-0 [&_pre]:p-4 {minHeightClass.replace(
						'min-h-',
						'[&_pre]:min-h-',
					)} [&_.shiki]:!bg-transparent"
				>
					<HighlightedCode code={colors} />
				</div>
			{:else}
				<!-- Plain text in the same box until the colors land, so the tab
				     never opens empty. -->
				<div
					class="overflow-auto text-site-body [&_pre]:m-0 [&_pre]:p-4 {minHeightClass.replace(
						'min-h-',
						'[&_pre]:min-h-',
					)}"
				>
					<pre><code>{code?.trim()}</code></pre>
				</div>
			{/if}
		</div>
	</div>
{/snippet}

{#if caption}
	<div class="flex flex-col gap-3">
		{@render frame()}
		<p class="pb-2 text-center text-site-caption text-muted-foreground">{caption}</p>
	</div>
{:else}
	{@render frame()}
{/if}
