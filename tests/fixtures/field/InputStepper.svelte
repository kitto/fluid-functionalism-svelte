<script lang="ts">
	import { Input } from '#lib/components/ui/input/index.js';

	let {
		initial = '',
		label = 'Seats',
		min = 1,
		max = 3,
		step,
	}: {
		initial?: string;
		label?: string;
		min?: number | null;
		max?: number;
		step?: string;
	} = $props();

	// svelte-ignore state_referenced_locally
	let value = $state(initial);
</script>

<Input type="number" aria-label={label} {min} {max} {step} bind:value />
