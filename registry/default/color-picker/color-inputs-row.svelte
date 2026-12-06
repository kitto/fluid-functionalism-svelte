<!-- Ported from mickadesign/fluid-functionalism registry/default/color-picker.tsx @ 033f95e7 (ColorInputsRow) -->
<script lang="ts">
	// ---------------------------------------------------------------------------
	// ColorInputsRow — adapts inputs to format
	// ---------------------------------------------------------------------------
	import { TooltipGroup } from '#lib/components/ui/tooltip/index.js';
	import ChannelTooltip from './channel-tooltip.svelte';
	import ColorInput from './color-input.svelte';
	import AlphaInput from './alpha-input.svelte';
	import {
		rgbToHsl,
		rgbToOklch,
		type ChannelKey,
		type ColorFormat,
		type ParsedColor,
	} from './color-picker.svelte.js';

	let {
		parsed,
		format,
		oklchHue,
		onChannelChange,
	}: {
		parsed: ParsedColor;
		format: ColorFormat;
		/** Sticky OKLCH hue override for display (preserves user's stated H across round-trip drift). */
		oklchHue?: number | null;
		onChannelChange: (key: ChannelKey, value: string) => void;
	} = $props();

	const alphaPct = $derived(Math.round(parsed.a * 100));

	// HEX is the one plain text field (no scrubbing): the "#" is a fixed
	// prefix, re-added on commit, and 8-digit input carries alpha.
	const hexNoHash = $derived(parsed.hex.replace(/^#/, '').toUpperCase());
	const hsl = $derived(rgbToHsl(parsed.r, parsed.g, parsed.b));
	// oklch
	// Chroma steps by 0.01 (Shift 0.1) with 2 decimals, capped at 0.4: above
	// the sRGB peak (about 0.32, pure magenta), so every displayable chroma is
	// reachable and anything past the gamut clips on commit.
	const oklch = $derived(rgbToOklch(parsed.r, parsed.g, parsed.b));
	const displayH = $derived(oklchHue ?? oklch.H);
</script>

{#snippet alpha()}
	<AlphaInput value={alphaPct} onCommit={(n) => onChannelChange('alphaPercent', String(n))} />
{/snippet}

{#if format === 'hex'}
	<div class="grid grid-cols-2 gap-2">
		<ChannelTooltip label="Hex">
			<ColorInput
				value={hexNoHash}
				onCommit={(next) => onChannelChange('hex', next.startsWith('#') ? next : `#${next}`)}
				ariaLabel="Hex value"
				prefix="#"
			/>
		</ChannelTooltip>
		{@render alpha()}
	</div>
{:else if format === 'rgb'}
	<div class="grid grid-cols-4 gap-1">
		<!-- One bubble names the channels: it glides from field to field. -->
		<TooltipGroup delayDuration={300}>
			<ChannelTooltip label="Red"
				><ColorInput
					value={String(parsed.r)}
					onCommit={(n) => onChannelChange('r', n)}
					ariaLabel="Red"
					align="center"
					inputMode="numeric"
					nudgeStep={1}
					nudgeShiftStep={10}
					scrubbable
					min={0}
					max={255}
				/></ChannelTooltip
			>
			<ChannelTooltip label="Green"
				><ColorInput
					value={String(parsed.g)}
					onCommit={(n) => onChannelChange('g', n)}
					ariaLabel="Green"
					align="center"
					inputMode="numeric"
					nudgeStep={1}
					nudgeShiftStep={10}
					scrubbable
					min={0}
					max={255}
				/></ChannelTooltip
			>
			<ChannelTooltip label="Blue"
				><ColorInput
					value={String(parsed.b)}
					onCommit={(n) => onChannelChange('b', n)}
					ariaLabel="Blue"
					align="center"
					inputMode="numeric"
					nudgeStep={1}
					nudgeShiftStep={10}
					scrubbable
					min={0}
					max={255}
				/></ChannelTooltip
			>
			{@render alpha()}
		</TooltipGroup>
	</div>
{:else if format === 'hsl'}
	<!-- Hue fields (HSL H here, OKLCH H below) pass `wrap`: hue is an angle, so
	     nudging past 360 continues at 1 instead of sticking at the end. -->
	<div class="grid grid-cols-4 gap-1">
		<TooltipGroup delayDuration={300}>
			<ChannelTooltip label="Hue"
				><ColorInput
					value={String(Math.round(hsl.h))}
					onCommit={(n) => onChannelChange('hSL', n)}
					ariaLabel="Hue"
					align="center"
					inputMode="numeric"
					nudgeStep={1}
					nudgeShiftStep={10}
					scrubbable
					min={0}
					max={360}
					wrap
				/></ChannelTooltip
			>
			<ChannelTooltip label="Saturation"
				><ColorInput
					value={String(Math.round(hsl.s * 100))}
					onCommit={(n) => onChannelChange('sSL', n)}
					ariaLabel="Saturation"
					align="center"
					inputMode="numeric"
					nudgeStep={1}
					nudgeShiftStep={10}
					scrubbable
					min={0}
					max={100}
				/></ChannelTooltip
			>
			<ChannelTooltip label="Lightness"
				><ColorInput
					value={String(Math.round(hsl.l * 100))}
					onCommit={(n) => onChannelChange('lSL', n)}
					ariaLabel="Lightness"
					align="center"
					inputMode="numeric"
					nudgeStep={1}
					nudgeShiftStep={10}
					scrubbable
					min={0}
					max={100}
				/></ChannelTooltip
			>
			{@render alpha()}
		</TooltipGroup>
	</div>
{:else}
	<div class="grid grid-cols-4 gap-1">
		<TooltipGroup delayDuration={300}>
			<ChannelTooltip label="Lightness"
				><ColorInput
					value={(oklch.L * 100).toFixed(0)}
					onCommit={(n) => onChannelChange('L', n)}
					ariaLabel="Lightness"
					align="center"
					inputMode="decimal"
					nudgeStep={1}
					nudgeShiftStep={10}
					scrubbable
					min={0}
					max={100}
				/></ChannelTooltip
			>
			<ChannelTooltip label="Chroma"
				><ColorInput
					value={oklch.C.toFixed(2)}
					onCommit={(n) => onChannelChange('C', n)}
					ariaLabel="Chroma"
					align="center"
					inputMode="decimal"
					nudgeStep={0.01}
					nudgeShiftStep={0.1}
					decimals={2}
					scrubbable
					min={0}
					max={0.4}
				/></ChannelTooltip
			>
			<ChannelTooltip label="Hue"
				><ColorInput
					value={displayH.toFixed(0)}
					onCommit={(n) => onChannelChange('H', n)}
					ariaLabel="Hue"
					align="center"
					inputMode="numeric"
					nudgeStep={1}
					nudgeShiftStep={10}
					scrubbable
					min={0}
					max={360}
					wrap
				/></ChannelTooltip
			>
			{@render alpha()}
		</TooltipGroup>
	</div>
{/if}
