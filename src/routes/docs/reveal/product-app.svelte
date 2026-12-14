<!-- Ported from mickadesign/fluid-functionalism app/docs/reveal/demos.tsx @ d26eb157 (ProductApp) -->
<script lang="ts">
	/** The app with real-world data: every request takes its own time, drawn
	 *  fresh on each replay, so blocks land in a different order each run. The
	 *  sidebar is quick, each metric is its own request, and the threads are the
	 *  slowest on average. */
	import { onMount } from 'svelte';
	import AppScreen, { type AppReady } from './app-screen.svelte';
	import { STATS } from './data.js';

	let { mainClassName }: { mainClassName: string } = $props();

	let ready = $state<AppReady>({
		sidebar: false,
		stats: STATS.map(() => false),
		threads: false,
	});

	function between(min: number, max: number) {
		return min + Math.random() * (max - min);
	}

	onMount(() => {
		const land = (update: (r: AppReady) => AppReady, min: number, max: number) =>
			setTimeout(() => (ready = update(ready)), between(min, max));
		const timers = [
			land((r) => ({ ...r, sidebar: true }), 150, 450),
			...STATS.map((_, i) =>
				land((r) => ({ ...r, stats: r.stats.map((on, j) => on || j === i) }), 400, 1300),
			),
			land((r) => ({ ...r, threads: true }), 700, 1600),
		];
		return () => timers.forEach(clearTimeout);
	});
</script>

<AppScreen {mainClassName} {ready} />
