<script lang="ts">
	import { ColorPicker } from '#lib/components/ui/color-picker/index.js';

	let { emitted }: { emitted: string[] } = $props();
	let color = $state('#6b97ff');
</script>

<ColorPicker
	value={color}
	hideEyedropper
	onValueChange={(v) => {
		emitted.push(v);
		color = v;
	}}
/>
