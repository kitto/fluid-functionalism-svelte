<!-- Ported from mickadesign/fluid-functionalism tests/date-picker.test.tsx @ 033f95e7 (Timed) -->
<script lang="ts">
	import { DatePicker } from '#lib/components/ui/date-picker/index.js';

	let { onTime }: { onTime: (time: string | null) => void } = $props();
	let time = $state<string | null>('11:00');
</script>

<DatePicker
	value={new Date(2026, 9, 21)}
	{time}
	onTimeChange={(t) => {
		onTime(t);
		time = t;
	}}
	hourCycle={24}
/>
