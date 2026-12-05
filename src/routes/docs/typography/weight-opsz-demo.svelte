<!-- Ported from mickadesign/fluid-functionalism app/docs/typography/demos.tsx @ 6c7bfa59 (WeightOpszDemo) -->
<script lang="ts">
	import { animate, easeInOut, motionValue, transform } from 'motion';
	import { fontWeights } from '#lib/font-weight.js';
	import { useReducedMotion } from '#lib/motion/index.js';
	import ComponentPreview from '#lib/docs/component-preview.svelte';
	import Specimen from './specimen.svelte';
	import WeightItem from './weight-item.svelte';
	import { useInView } from './in-view.svelte.js';
	import {
		ITEM_BOTTOM,
		ITEM_TOP,
		LOOP_S,
		Y_KEYS,
		Y_TIMES,
		selectedAt,
		wider,
	} from './weight-script.js';

	let plain = $state<number | null>(null);
	let paired = $state<number | null>(null);
	// A cursor clicks the item on and off while the demo is on screen, in both
	// at once: 2px is hard to see standing still, and easy to see jump. A real
	// pointer inside the demo takes over and clicks it itself; reduced motion
	// leaves it to the reader, with the item on.
	const view = useInView(0.5);
	const reduceMotion = $derived.by(useReducedMotion());
	let userInside = $state(false);
	const scripted = $derived(view.inView && !reduceMotion && !userInside);
	let selected = $state(true);

	const progress = motionValue(0);
	const toY = transform(Y_TIMES, Y_KEYS, { ease: easeInOut });
	let y = $state(toY(0));
	let scriptOver = $state(false);
	let controls: ReturnType<typeof animate> | null = null;

	// One animation, paused and resumed in place, so the reader's pointer
	// holds the current frame.
	$effect(() => {
		if (!scripted) {
			controls?.pause();
			return;
		}
		if (controls) {
			controls.play();
			return;
		}
		controls = animate(progress, [0, 1], { duration: LOOP_S, ease: 'linear', repeat: Infinity });
	});
	$effect(() => () => controls?.stop());

	$effect(() =>
		progress.on('change', (p) => {
			if (!scripted) return;
			selected = selectedAt(p);
			y = toY(p);
			scriptOver = y >= ITEM_TOP && y <= ITEM_BOTTOM;
		}),
	);

	const cursor = $derived(scripted ? { y, over: scriptOver } : null);
	const toggle = () => (selected = !selected);
</script>

<ComponentPreview hideHeader>
	<div
		role="presentation"
		class="grid w-full max-w-xl gap-5 sm:grid-cols-2"
		{@attach view.attach}
		onmouseenter={() => (userInside = true)}
		onmousemove={() => (userInside = true)}
		onpointerdown={() => (userInside = true)}
		onmouseleave={() => (userInside = false)}
	>
		<!-- Weight alone leaves optical size on auto: the font size, 14 at
		     the axis floor, either way. -->
		<Specimen good={false} caption={`Weight only${wider(plain)}`}>
			<WeightItem
				settings={["'wght' 400", "'wght' 550"]}
				{selected}
				onToggle={toggle}
				{cursor}
				onDelta={(px) => (plain = px)}
			/>
		</Specimen>
		<Specimen good caption={`Weight + optical size${wider(paired)}`}>
			<WeightItem
				settings={[fontWeights.normal, fontWeights.semibold]}
				{selected}
				onToggle={toggle}
				{cursor}
				onDelta={(px) => (paired = px)}
			/>
		</Specimen>
	</div>
</ComponentPreview>
