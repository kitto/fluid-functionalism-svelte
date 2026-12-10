<!-- Ported from mickadesign/fluid-functionalism lib/docs/icons/sections.tsx @ d26eb157 (StrokeWeight) -->
<script lang="ts">
	// Svelte: the stylesheet goes in as a <svelte:element> style, as upstream's <style> inside markup.
	import { untrack, type Snippet } from 'svelte';
	import {
		STROKE_WEIGHT_CSS,
		setPageStroke,
		setScopedStroke,
		setSetPageStroke,
		strokeVars,
	} from './sections.svelte.js';

	/** Body and heading weights that follow the icons' stroke, so type and icons
	 *  thicken together: 1.75 keeps the site's 400 / 550 / 700, 1.5 is 350 / 513
	 *  / 675, 1 is 250 / 438 / 625 and 2 is 450 / 588 / 725.
	 *  `onStrokeChange` lets the weights tile's sliders set it. `scope` is how
	 *  far the stroke reaches: the whole page, or only the weights section, so
	 *  its sliders demonstrate the idea without redrawing every other tile. */
	let {
		stroke,
		onStrokeChange,
		scope = 'page',
		children,
	}: {
		stroke: number;
		onStrokeChange?: (stroke: number) => void;
		scope?: 'page' | 'section';
		children: Snippet;
	} = $props();

	const vars = $derived(strokeVars(stroke));
	const section = untrack(() => scope) === 'section';
	setSetPageStroke(() => onStrokeChange ?? null);
	if (section) {
		setScopedStroke({
			get stroke() {
				return stroke;
			},
			get vars() {
				return vars;
			},
		});
	} else {
		setPageStroke({
			get stroke() {
				return stroke;
			},
		});
	}
</script>

{#if section}
	<svelte:element this={"style"}>{STROKE_WEIGHT_CSS}</svelte:element>
	{@render children()}
{:else}
	<div
		class="stroke-weight"
		style:--w-normal={vars.normal}
		style:--w-semibold={vars.semibold}
		style:--w-bold={vars.bold}
	>
		<svelte:element this={"style"}>{STROKE_WEIGHT_CSS}</svelte:element>
		{@render children()}
	</div>
{/if}
