<!-- Ported from mickadesign/fluid-functionalism registry/default/color-picker.tsx @ 033f95e7 (AlphaInput) -->
<script lang="ts">
	import ChannelTooltip from './channel-tooltip.svelte';
	import ColorInput from './color-input.svelte';

	// Alpha shows as a whole percent in every format, so one field reads the
	// same whichever format is active.
	let { value, onCommit }: { value: number; onCommit: (n: number) => void } = $props();
</script>

<ChannelTooltip label="Alpha">
	<ColorInput
		value={`${value}%`}
		onCommit={(input) => {
			const n = parseFloat(input.replace('%', ''));
			if (Number.isNaN(n)) return;
			onCommit(Math.max(0, Math.min(100, Math.round(n))));
		}}
		ariaLabel="Alpha"
		align="center"
		inputMode="numeric"
		nudgeStep={1}
		nudgeShiftStep={10}
		hasPercent
		scrubbable
		min={0}
		max={100}
	/>
</ChannelTooltip>
