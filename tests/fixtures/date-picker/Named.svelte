<!-- Ported from mickadesign/fluid-functionalism tests/date-picker.test.tsx @ 6c7bfa59 (the named form) -->
<script lang="ts">
	import { DatePicker } from '#lib/components/ui/date-picker/index.js';
</script>

<form>
	<DatePicker name="when" value={new Date(2026, 9, 21)} time="11:00" onTimeChange={() => {}} />
</form>
