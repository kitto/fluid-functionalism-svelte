<!-- Ported from mickadesign/fluid-functionalism app/components/bento-previews.tsx @ d26eb157 (DatePickerPreview) -->
<script lang="ts">
	import { DatePicker } from '#lib/components/ui/date-picker/index.js';
	import { demoToday } from '#lib/demo-today.js';

	let date = $state<Date | undefined>(demoToday());
</script>

<div class="flex w-full max-w-[280px] justify-center">
	<DatePicker bind:value={date} />
</div>
