<!-- Ported from mickadesign/fluid-functionalism registry/default/color-picker.tsx @ 6c7bfa59 (ColorPicker) -->
<script lang="ts">
	// ---------------------------------------------------------------------------
	// ColorPicker (panel)
	// ---------------------------------------------------------------------------
	import { untrack } from 'svelte';
	import { cn } from '#lib/utils.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { SizeProvider } from '#lib/size-context/index.js';
	import { useSurface, SurfaceProvider } from '#lib/surface-context/index.js';
	import { surfaceClasses } from '#lib/surface-classes.js';
	import SaturationSquare from './saturation-square.svelte';
	import HueSlider from './hue-slider.svelte';
	import AlphaSlider from './alpha-slider.svelte';
	import FormatDropdown from './format-dropdown.svelte';
	import EyeDropperButton from './eye-dropper-button.svelte';
	import ColorInputsRow from './color-inputs-row.svelte';
	import SwatchStrip from './swatch-strip.svelte';
	import {
		buildParsed,
		clamp01,
		formatValueByFormat,
		hslToRgb,
		hsvToRgb,
		oklchToRgb,
		parseColor,
		resolveCssColor,
		rgbToHsl,
		rgbToHsv,
		rgbToOklch,
		PANEL_WIDTH,
		type ChannelKey,
		type ColorFormat,
		type ColorPickerProps,
	} from './color-picker.svelte.js';

	let {
		value = $bindable(),
		// A starting color for the picker, not the accent.
		defaultValue = '#6B97FF',
		onValueChange,
		format,
		defaultFormat = 'hex',
		onFormatChange,
		swatches,
		hideEyedropper,
		formatOpen,
		defaultFormatOpen,
		size,
		class: className,
		ref = $bindable(null),
		...props
	}: ColorPickerProps = $props();

	const isControlled = $derived(value !== undefined);
	let internalValue = $state(untrack(() => value ?? defaultValue));
	const currentRawValue = $derived(isControlled ? (value as string) : internalValue);

	const isFormatControlled = $derived(format !== undefined);
	let internalFormat = $state<ColorFormat>(untrack(() => defaultFormat));
	const currentFormat = $derived(isFormatControlled ? (format as ColorFormat) : internalFormat);

	// Internal HSV state (canonical). H is preserved across S=0 / V=0
	// transitions. Deliberately computed once from the initial value only.
	let hsv = $state(
		untrack(() => {
			const p = parseColor(currentRawValue);
			if (!p) return { h: 0, s: 1, v: 1, a: 1 };
			const hsv = rgbToHsv(p.r, p.g, p.b);
			return { h: hsv.s === 0 ? 0 : hsv.h, s: hsv.s, v: hsv.v, a: p.a };
		}),
	);

	// Sticky OKLCH hue: preserves the user's stated OKLCH H across the lossy
	// RGB round-trip (so the displayed H doesn't drift after release) and
	// across achromatic colors (where RGB-derived H would collapse to 0).
	// Cleared when the hue moves through another channel: the hue rail, HSL
	// hue, RGB, hex, swatches, the eyedropper, or an outside value. The
	// square, alpha, and HSL S/L edits keep it.
	let oklchHue = $state<number | null>(null);

	// External value sync — when controlled value changes from outside, sync
	// HSV, during the render that brings it. lastEmitted holds the string
	// this panel last emitted. When a controlled parent echoes it straight
	// back, the sync skips it, so re-parsing a rounded string never snaps HSV
	// or drops a held hue.
	// Svelte: in a pre-effect, before the DOM updates, for upstream's sync during render.
	let lastEmitted = '';
	let syncedValue = untrack(() => value);
	$effect.pre(() => {
		const next = value;
		untrack(() => {
			if (!isControlled || next === syncedValue) return;
			syncedValue = next;
			const p = next !== lastEmitted ? parseColor(next as string) : null;
			if (p) {
				oklchHue = null;
				const newHsv = rgbToHsv(p.r, p.g, p.b);
				// A gray, white or black from outside keeps the hue already in state.
				hsv = {
					h: newHsv.s === 0 ? hsv.h : newHsv.h,
					s: newHsv.s,
					v: newHsv.v,
					a: p.a,
				};
			}
		});
	});

	const parsed = $derived(buildParsed(hsv.h, hsv.s, hsv.v, hsv.a));

	// Svelte: an emitted string reaches a bound `value` too; an unbound one is overridden
	// locally until the parent passes a new value (the primitives' DIVERGENCES, "bind:open").
	function emit(formatted: string) {
		lastEmitted = formatted;
		if (isControlled) {
			syncedValue = formatted;
			value = formatted;
		} else internalValue = formatted;
	}

	// Write path for the square, rails and numeric channel fields: merge into HSV,
	// format in the current format, record it as emitted, then notify.
	const updateHsv = (next: { h?: number; s?: number; v?: number; a?: number }) => {
		const merged = { ...hsv, ...next };
		hsv = merged;
		const p = buildParsed(merged.h, merged.s, merged.v, merged.a);
		const formatted = formatValueByFormat(p, currentFormat);
		emit(formatted);
		onValueChange?.(formatted, p);
	};

	// Switching format re-emits the same color as a string in the new format
	// through onValueChange, so a consumer storing the string stays in the
	// format the user picked without touching the color.
	const handleFormatChange = (f: ColorFormat) => {
		if (!isFormatControlled) internalFormat = f;
		onFormatChange?.(f);
		// Re-emit value in new format
		const formatted = formatValueByFormat(parsed, f);
		emit(formatted);
		onValueChange?.(formatted, parsed);
	};

	// Whole-color entry point shared by the hex field, swatches and the
	// eyedropper. An unreadable string is dropped (the color stays put), and
	// a gray, white or black keeps the hue already in state.
	const handleHexCommit = (input: string) => {
		// resolveCssColor falls back to browser normalization so named CSS
		// colors ("red", "tomato") from swatches work too. (The hex field
		// prefixes "#" to what is typed, so a typed name arrives as "#red"
		// and is rejected.) Safe here: this only ever runs inside event handlers.
		const p = resolveCssColor(input);
		if (!p) return;
		oklchHue = null;
		const newHsv = rgbToHsv(p.r, p.g, p.b);
		const merged = {
			h: newHsv.s === 0 ? hsv.h : newHsv.h,
			s: newHsv.s,
			v: newHsv.v,
			a: p.a,
		};
		hsv = merged;
		const next = buildParsed(merged.h, merged.s, merged.v, merged.a);
		const formatted = formatValueByFormat(next, currentFormat);
		emit(formatted);
		onValueChange?.(formatted, next);
	};

	const handleSwatchPick = (sw: string) => {
		handleHexCommit(sw);
	};

	const handleEyedrop = (hex: string) => {
		handleHexCommit(hex);
	};

	// The current color at full opacity: the alpha rail's thumb and the
	// opaque end of its gradient.
	const solidHueRgb = $derived(hsvToRgb(hsv.h, hsv.s, hsv.v));
	const solidR = $derived(Math.round(solidHueRgb.r));
	const solidG = $derived(Math.round(solidHueRgb.g));
	const solidB = $derived(Math.round(solidHueRgb.b));
	const solidColorString = $derived(`rgb(${solidR}, ${solidG}, ${solidB})`);
	const shape = useShape();
	const substrate = $derived.by(useSurface());
	// The picker panel uses bg-card (surface-3) by default; when wrapped in
	// ColorPickerPopover the className override pushes it higher. Either way,
	// announce the panel's effective level so descendants (FormatDropdown,
	// etc.) elevate above it instead of colliding at the same surface.
	const pickerLevel = $derived(Math.max(substrate, 3));

	// RGB, HSL and OKLCH edits rebuild the color in their own space
	// from the current rounded RGB, convert back to HSV, and substitute
	// a held hue whenever the result has no saturation.
	const onChannelChange = (channel: ChannelKey, value: string) => {
		const p = { ...parsed };
		switch (channel) {
			case 'hex':
				handleHexCommit(value as string);
				return;
			case 'r':
			case 'g':
			case 'b': {
				oklchHue = null;
				const r = channel === 'r' ? Number(value) : p.r;
				const g = channel === 'g' ? Number(value) : p.g;
				const b = channel === 'b' ? Number(value) : p.b;
				const hsvVal = rgbToHsv(r, g, b);
				updateHsv({
					h: hsvVal.s === 0 ? hsv.h : hsvVal.h,
					s: hsvVal.s,
					v: hsvVal.v,
				});
				return;
			}
			case 'hSL':
			case 'sSL':
			case 'lSL': {
				if (channel === 'hSL') oklchHue = null;
				const hsl = rgbToHsl(p.r, p.g, p.b);
				const h2 = channel === 'hSL' ? Number(value) : hsl.h;
				const s2 = channel === 'sSL' ? Number(value) / 100 : hsl.s;
				const l2 = channel === 'lSL' ? Number(value) / 100 : hsl.l;
				const rgb = hslToRgb(h2, clamp01(s2), clamp01(l2));
				const hsvVal = rgbToHsv(rgb.r, rgb.g, rgb.b);
				// On a gray, a typed HSL hue still becomes the held HSV hue,
				// so the square and hue rail pick it up. S/L edits read the
				// hue back from rounded RGB instead, which is 0 on a gray.
				updateHsv({
					h: hsvVal.s === 0 ? h2 : hsvVal.h,
					s: hsvVal.s,
					v: hsvVal.v,
				});
				return;
			}
			case 'L':
			case 'C':
			case 'H': {
				const cur = rgbToOklch(p.r, p.g, p.b);
				// For L/C edits, anchor on the user's last stated H so we
				// don't drift along with chroma changes.
				const baseH = oklchHue ?? cur.H;
				const L = channel === 'L' ? Number(value) / 100 : cur.L;
				const C = channel === 'C' ? Number(value) : cur.C;
				const H = channel === 'H' ? Number(value) : baseH;
				// Any OKLCH edit makes H sticky: chroma can go to 0 and back
				// and the color returns to the hue the user set.
				oklchHue = H;
				const rgb = oklchToRgb(clamp01(L), Math.max(0, C), H);
				const hsvVal = rgbToHsv(rgb.r, rgb.g, rgb.b);
				updateHsv({
					h: hsvVal.s === 0 ? hsv.h : hsvVal.h,
					s: hsvVal.s,
					v: hsvVal.v,
				});
				return;
			}
			case 'alphaPercent': {
				const a = clamp01(Number(value) / 100);
				updateHsv({ a });
				return;
			}
		}
	};
</script>

<!-- A size prop pins the whole panel — format dropdown, inputs, eyedropper
     (Svelte context crosses portals) — to one step of the ladder. -->
{#snippet root()}
	<SurfaceProvider value={pickerLevel}>
		<!-- p-3 is the 12px inset SaturationSquare subtracts from this
		     container's radius; change one and the corners stop nesting. -->
		<div
			bind:this={ref}
			class={cn(
				'flex flex-col gap-2 p-3',
				surfaceClasses(pickerLevel, 1),
				shape.container,
				className,
			)}
			style:width="{PANEL_WIDTH}px"
			{...props}
		>
			<SaturationSquare h={hsv.h} s={hsv.s} v={hsv.v} onChange={(s, v) => updateHsv({ s, v })} />

			<!-- A hue picked on the rail is a new stated hue, so the sticky
			     OKLCH hue is dropped and OKLCH H follows the color again. -->
			<div class="flex flex-col [&>*]:mb-0 [&>*:not(:first-child)]:-mt-px">
				<HueSlider
					h={hsv.h}
					onChange={(h) => {
						oklchHue = null;
						updateHsv({ h });
					}}
				/>
				<AlphaSlider
					a={hsv.a}
					solidColor={solidColorString}
					{solidR}
					{solidG}
					{solidB}
					onChange={(a) => updateHsv({ a })}
				/>
			</div>

			<div class="grid grid-cols-2 gap-2">
				<FormatDropdown
					value={currentFormat}
					onChange={handleFormatChange}
					open={formatOpen}
					defaultOpen={defaultFormatOpen}
				/>
				{#if !hideEyedropper}<EyeDropperButton onPick={handleEyedrop} />{/if}
			</div>

			<ColorInputsRow {parsed} format={currentFormat} {oklchHue} {onChannelChange} />

			{#if swatches && swatches.length > 0}
				<SwatchStrip {swatches} current={parsed.hex} onPick={handleSwatchPick} />
			{/if}
		</div>
	</SurfaceProvider>
{/snippet}

{#if size}
	<SizeProvider {size}>{@render root()}</SizeProvider>
{:else}
	{@render root()}
{/if}
