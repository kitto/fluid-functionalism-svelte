<!-- Ported from mickadesign/fluid-functionalism registry/base/slider.tsx @ d26eb157 (Slider) -->
<script lang="ts">
	// ---------------------------------------------------------------------------
	// Slider — the public component, riding the size ladder.
	//
	// The two historical designs are the two ladder steps: the comfortable
	// pips/scrubber design renders at the default step, the dense original
	// design at the compact step. Features only the compact engine implements
	// (range values, discrete step lists, value display, track styling) force
	// it regardless of the resolved step, so no capability is ever lost.
	// ---------------------------------------------------------------------------
	import { omit } from '#lib/omit.js';
	import { useSizeVariant } from '#lib/size-context/index.js';
	import CompactSlider from './compact-slider.svelte';
	import ComfortableSlider from './comfortable-slider.svelte';
	import {
		COMPACT_ENGINE_PROPS,
		type SliderComfortableProps,
		type SliderProps,
		type SliderValue,
	} from './slider.js';

	let {
		size,
		variant = 'pips',
		value = $bindable(),
		ref = $bindable(null),
		...props
	}: SliderProps = $props();

	// `size` and `variant` come off first, so neither reaches the compact
	// engine's root div.
	const resolved = useSizeVariant(() => size);
	// Presence, not truthiness: an explicit showValue={false} or
	// hideFill={false} still picks the compact engine, the only one that
	// reads those props.
	const needsCompactEngine = $derived(
		Array.isArray(value) || COMPACT_ENGINE_PROPS.some((key) => props[key] !== undefined),
	);

	// Compact-engine-only fields — all undefined on this path (any defined
	// one would have routed to the compact engine above).
	const html = $derived(
		omit(props as Record<string, unknown>, COMPACT_ENGINE_PROPS) as Omit<
			SliderComfortableProps,
			'value'
		>,
	);
</script>

{#if resolved() === 'compact' || needsCompactEngine}
	<CompactSlider bind:value bind:ref {...props} />
{:else}
	<ComfortableSlider
		bind:value={
			() => value as number,
			(v) => {
				value = v as SliderValue;
			}
		}
		bind:ref
		{variant}
		{...html}
		onChange={props.onChange as ((v: number) => void) | undefined}
	/>
{/if}
