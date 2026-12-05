<!-- Ported from mickadesign/fluid-functionalism app/docs/typography/demos.tsx @ 033f95e7 (NumbersDemo) -->
<script lang="ts">
	import { useReducedMotion } from '#lib/motion/index.js';
	import ComponentPreview from '#lib/docs/component-preview.svelte';
	import Specimen from './specimen.svelte';
	import CountRow from './count-row.svelte';
	import { useInView } from './in-view.svelte.js';
	import { COUNT_FROM, COUNT_TO, CYCLE_TICKS, TICK_MS, drift } from './numbers.js';

	let proportional = $state<number | null>(null);
	let tabular = $state<number | null>(null);
	// The count climbs in both rows at once while the demo is on screen, and
	// holds while a pointer is inside so a frame can be read. Reduced motion
	// shows the last count.
	const view = useInView(0.5);
	const reduceMotion = $derived.by(useReducedMotion());
	let held = $state(false);
	let tick = $state(0);
	const playing = $derived(view.inView && !reduceMotion && !held);

	$effect(() => {
		if (!playing) return;
		const id = setInterval(() => (tick = (tick + 1) % CYCLE_TICKS), TICK_MS);
		return () => clearInterval(id);
	});

	const count = $derived(reduceMotion ? COUNT_TO : Math.min(COUNT_FROM + tick, COUNT_TO));
</script>

<ComponentPreview hideHeader>
	<div
		role="presentation"
		class="grid w-full max-w-xl gap-5 sm:grid-cols-2"
		{@attach view.attach}
		onmouseenter={() => (held = true)}
		onmouseleave={() => (held = false)}
	>
		<Specimen good={false} caption={`Proportional digits${drift(proportional)}`}>
			<CountRow numeric="normal-nums" {count} onDrift={(px) => (proportional = px)} />
		</Specimen>
		<Specimen good caption={`Tabular digits${drift(tabular)}`}>
			<CountRow numeric="tabular-nums" {count} onDrift={(px) => (tabular = px)} />
		</Specimen>
	</div>
</ComponentPreview>
