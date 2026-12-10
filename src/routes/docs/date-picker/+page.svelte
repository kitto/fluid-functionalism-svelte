<!-- Ported from mickadesign/fluid-functionalism app/docs/date-picker/page.tsx @ d26eb157 -->
<script lang="ts">
	// Svelte: the code samples are Svelte; the pickers bind their values where upstream pairs
	// each with its change handler.
	import {
		DatePicker,
		type DateRange,
		type TimeRange,
	} from '#lib/components/ui/date-picker/index.js';
	import ComponentPreview from '#lib/docs/component-preview.svelte';
	import PropsTable from '#lib/docs/props-table.svelte';
	import DocPage from '#lib/docs/doc-page.svelte';
	import DocSection from '#lib/docs/doc-section.svelte';
	import { apiReference } from '#lib/docs/api/date-picker.js';
	import { demoPresets } from '#lib/docs/date-picker-demo.js';
	import { demoToday } from '#lib/demo-today.js';
	import { bookingCode, eventCode, rangeCode, singleCode, timeCode } from './code.js';

	function addDays(date: Date, days: number) {
		return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
	}

	let date = $state<Date | undefined>(undefined);
	let range = $state<DateRange | undefined>(undefined);
	const presets = demoPresets();
	let eventDate = $state<Date | undefined>(demoToday());
	let eventTime = $state<TimeRange | null>({ start: '11:00', end: '12:45' });
	let deadline = $state<Date | undefined>(undefined);
	let deadlineTime = $state<string | null>(null);
	let stay = $state<DateRange | undefined>(undefined);
	const booked = [3, 4, 5, 11, 12].map((n) => addDays(demoToday(), n));
</script>

<svelte:head>
	<title>DatePicker · Fluid Functionalism for Svelte</title>
</svelte:head>

<DocPage
	title="DatePicker"
	slug="date-picker"
	description="Outline or ghost trigger for a date, a range, or a date and a time: a calendar popover with presets, and time slot lists that show each duration."
>
	<!-- PENDING: the Playground section; the playgrounds are not in version 1. -->

	<DocSection title="Date">
		<p class="text-site-body text-muted-foreground">
			Opens on the selected day, or today. Pick one and it closes.
		</p>
		<ComponentPreview code={singleCode} minHeightClass="min-h-[420px]" align="top">
			<div class="w-full">
				<DatePicker bind:value={date} />
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Range with presets">
		<p class="text-site-body text-muted-foreground">
			Pick a start and an end, or a preset. It closes once the end is set; <code>Escape</code>
			mid-pick puts the previous range back.
		</p>
		<ComponentPreview code={rangeCode} minHeightClass="min-h-[460px]" align="top">
			<div class="w-full">
				<DatePicker mode="range" bind:value={range} {presets} />
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Date and time">
		<p class="text-site-body text-muted-foreground">
			2 segments, 2 popovers. Type <code>1130</code> or <code>11:30am</code> in a time, or arrow through
			the slots. The end list counts the duration from the start.
		</p>
		<ComponentPreview code={eventCode} minHeightClass="min-h-[420px]" align="top">
			<div class="w-full">
				<DatePicker variant="ghost" bind:value={eventDate} bind:timeRange={eventTime} />
			</div>
		</ComponentPreview>
		<p class="text-site-body text-muted-foreground">
			<code>time</code> takes one time instead. <code>step</code> sets the minutes between slots.
		</p>
		<ComponentPreview code={timeCode} minHeightClass="min-h-[420px]" align="top">
			<div class="w-full">
				<DatePicker bind:value={deadline} bind:time={deadlineTime} step={30} />
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Booked days">
		<p class="text-site-body text-muted-foreground">
			<code>calendarProps</code> reaches the calendar inside: booked nights, past days, cell size.
		</p>
		<ComponentPreview code={bookingCode} minHeightClass="min-h-[460px]" align="top">
			<div class="w-full">
				<DatePicker
					mode="range"
					bind:value={stay}
					placeholder="Check in → check out"
					calendarProps={{ booked, disabled: { before: demoToday() } }}
				/>
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="API Reference">
		<PropsTable groups={apiReference} />
	</DocSection>
</DocPage>
