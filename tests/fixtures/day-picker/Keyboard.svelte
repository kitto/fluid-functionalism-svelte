<!-- Ported from gpbl/react-day-picker examples/Keyboard.tsx @ v10.0.2 -->
<script lang="ts">
	import { DayPicker, type DayPickerProps, type PropsSingle } from '#lib/day-picker/index.js';

	let props: DayPickerProps & PropsSingle = $props();
	let selected = $state<Date | undefined>(undefined);
</script>

<DayPicker
	{...props}
	{selected}
	onSelect={(date: Date | undefined) => (selected = date)}
	mode="single"
	today={new Date(2022, 5, 10)}
/>
