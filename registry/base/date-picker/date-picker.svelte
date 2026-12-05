<!-- Ported from mickadesign/fluid-functionalism registry/base/date-picker.tsx @ 033f95e7 (DatePicker) -->
<script lang="ts">
	import {
		DatePickerCore,
		type DatePickerProps,
	} from '#lib/components/ui/date-picker-core/index.js';
	import DatePickerPopover from './date-picker-popover.svelte';

	// Svelte: the bindable values pass through to the core (`bind:value`, `bind:open`,
	// `bind:time`, `bind:timeRange`).
	let {
		value = $bindable(),
		open = $bindable(),
		time = $bindable(),
		timeRange = $bindable(),
		...props
	}: DatePickerProps = $props();
</script>

<DatePickerCore
	{...props as DatePickerProps}
	bind:value={() => value as never, (v) => (value = v)}
	bind:open
	bind:time
	bind:timeRange
	Popover={DatePickerPopover}
/>
