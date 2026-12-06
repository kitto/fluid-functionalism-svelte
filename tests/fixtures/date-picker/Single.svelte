<!-- Ported from mickadesign/fluid-functionalism tests/date-picker.test.tsx @ 033f95e7 (Single, Picker) -->
<script lang="ts">
	import { DatePicker } from '#lib/components/ui/date-picker/index.js';

	let { onPick }: { onPick?: (date: Date | undefined) => void } = $props();
	let date = $state<Date | undefined>(new Date(2026, 9, 21));
</script>

<DatePicker
	value={date}
	onValueChange={(d: Date | undefined) => {
		onPick?.(d);
		date = d;
	}}
	locale="en-US"
/>
