<!-- Ported from mickadesign/fluid-functionalism app/docs/calendar/page.tsx @ 6c7bfa59 -->
<script lang="ts">
	// Svelte: the code samples are Svelte; the pickers bind `selected` where upstream pairs it
	// with onSelect, and the price is a `dayDetailContent` snippet for the node upstream returns.
	import { Calendar, type DateRange } from '#lib/components/ui/calendar/index.js';
	import ComponentPreview from '#lib/docs/component-preview.svelte';
	import PropsTable from '#lib/docs/props-table.svelte';
	import DocPage from '#lib/docs/doc-page.svelte';
	import DocSection from '#lib/docs/doc-section.svelte';
	import { apiReference } from '#lib/docs/api/calendar.js';
	import { demoBookedDays } from '#lib/docs/calendar-demo.js';
	import { demoToday } from '#lib/demo-today.js';
	import {
		availableCode,
		bookingCode,
		rangeCode,
		singleCode,
		sizeCode,
		verticalCode,
		weekNumbersCode,
	} from './code.js';

	/**
	 * A made-up nightly rate per day for the cell size demo, $99 to $189. Hashed
	 * from the date, so it varies day to day but renders the same on the server
	 * and the client.
	 */
	function demoRate(day: Date) {
		const seed = day.getFullYear() * 400 + day.getMonth() * 32 + day.getDate();
		const hash = Math.imul(seed, 2654435761) >>> 0;
		return 99 + ((hash >>> 8) % 10) * 10;
	}

	let date = $state<Date | undefined>(demoToday());
	let range = $state<DateRange | undefined>(undefined);
	let stacked = $state<DateRange | undefined>(undefined);
	let booking = $state<DateRange | undefined>(undefined);
	let weekday = $state<Date | undefined>(undefined);
	let big = $state<Date | undefined>(demoToday());
	let week = $state<Date | undefined>(demoToday());
	const booked = demoBookedDays();
</script>

<svelte:head>
	<title>Calendar · Fluid Functionalism for Svelte</title>
</svelte:head>

<DocPage
	title="Calendar"
	slug="calendar"
	description="Month grid for a day or a range: one fluid hover across both months, a range band that follows the pointer, booked and unavailable days, and week numbers."
>
	<!-- PENDING: the Playground section; the playgrounds are not in version 1. -->

	<DocSection title="Single">
		<p class="text-site-body text-muted-foreground">
			Click a day, or arrow to it and press <code>Enter</code>. <code>PageUp</code> and
			<code>PageDown</code> change the month.
		</p>
		<ComponentPreview code={singleCode} minHeightClass="min-h-[360px]">
			<Calendar bind:selected={date} />
		</ComponentPreview>
	</DocSection>

	<DocSection title="Range">
		<p class="text-site-body text-muted-foreground">
			2 months, one hover. Pick a start, then move: the band follows the pointer across the month
			break.
		</p>
		<ComponentPreview code={rangeCode} minHeightClass="min-h-[360px]">
			<Calendar mode="range" numberOfMonths={2} orientation="horizontal" bind:selected={range} />
		</ComponentPreview>
	</DocSection>

	<DocSection title="Stacked months">
		<p class="text-site-body text-muted-foreground">
			<code>orientation="vertical"</code> stacks the months under one weekday row, which stays put
			when they scroll in a shorter box. <code>auto</code> picks this when 2 months don't fit side by
			side.
		</p>
		<ComponentPreview code={verticalCode}>
			<Calendar mode="range" numberOfMonths={2} orientation="vertical" bind:selected={stacked} />
		</ComponentPreview>
	</DocSection>

	<DocSection title="Booked and unavailable">
		<p class="text-site-body text-muted-foreground">
			Booked days are struck through and a range can't cross them. Past days only fade.
		</p>
		<ComponentPreview code={bookingCode} minHeightClass="min-h-[360px]">
			<Calendar mode="range" bind:selected={booking} {booked} disabled={{ before: demoToday() }} />
		</ComponentPreview>
		<p class="text-site-body text-muted-foreground">
			<code>available</code> flips the rule: every day it doesn't match is unavailable.
		</p>
		<ComponentPreview code={availableCode} minHeightClass="min-h-[360px]">
			<Calendar bind:selected={weekday} available={{ dayOfWeek: [1, 2, 3, 4, 5] }} />
		</ComponentPreview>
	</DocSection>

	<DocSection title="Cell size">
		<p class="text-site-body text-muted-foreground">
			<code>cellSize</code> sets the cell in px; the numbers keep their size. <code>dayDetail</code>
			puts a line under each number, a price here, and needs the room of a taller cell. It takes any node:
			good deals show green.
		</p>
		<ComponentPreview code={sizeCode} minHeightClass="min-h-[420px]">
			<Calendar cellSize={56} bind:selected={big} dayDetail={(day) => '$' + demoRate(day)}>
				{#snippet dayDetailContent(price, day)}
					<span class={demoRate(day) <= 119 ? 'text-[color:var(--success)]' : undefined}
						>{price}</span
					>
				{/snippet}
			</Calendar>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Week numbers">
		<p class="text-site-body text-muted-foreground">
			ISO week numbers in a muted column, with weeks starting on Monday.
		</p>
		<ComponentPreview code={weekNumbersCode} minHeightClass="min-h-[360px]">
			<Calendar showWeekNumber bind:selected={week} />
		</ComponentPreview>
	</DocSection>

	<DocSection title="API Reference">
		<PropsTable groups={apiReference} />
	</DocSection>
</DocPage>
