<script lang="ts">
	import { ColorPickerPopover } from '#lib/components/ui/color-picker/index.js';

	let { emitted }: { emitted: string[] } = $props();
	let color = $state('#6B97FF');
</script>

<ColorPickerPopover
	triggerLabel="Fill"
	bind:value={color}
	swatches={['#000000', { color: '#FF3B30', label: 'Red' }, 'tomato']}
	onValueChange={(v) => emitted.push(v)}
/>
<output data-testid="color">{color}</output>
