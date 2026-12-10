<!-- Ported from mickadesign/fluid-functionalism app/components/bento-previews.tsx @ d26eb157 (ColorPickerPreview) -->
<script lang="ts">
	import {
		ColorPicker,
		ColorPickerPortalContainer,
	} from '#lib/components/ui/color-picker/index.js';
	import { accentHexOf, accentSwatches, useAccent } from '#lib/docs/accent.svelte.js';

	let container = $state<HTMLDivElement | null>(null);
	// The site's accent, live: the picker shows it, its swatches are the
	// presets, and any color picked here becomes the accent everywhere, as
	// the right panel's Accent row does.
	const accent = useAccent();
</script>

<!-- `relative` is load-bearing: the FormatDropdown (HEX/RGB/HSL/OKLCH) portals
     INTO this wrapper and uses absolute positioning computed against the
     wrapper's bounding rect. Without `relative`, the menu's absolute coords
     resolve against the next positioned ancestor (the BentoCard's `.relative`
     outer wrapper), so the dropdown lands far to the left of the picker. -->
<div bind:this={container} class="relative w-full max-w-[280px]">
	<ColorPickerPortalContainer value={container}>
		<ColorPicker
			value={accent.hex}
			onValueChange={(_, parsed) => accent.setColor(accentHexOf(parsed))}
			swatches={accentSwatches(accent.dark)}
		/>
	</ColorPickerPortalContainer>
</div>
