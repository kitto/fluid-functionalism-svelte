<script lang="ts">
	import { Slider, type SliderValue } from '#lib/components/ui/slider/index.js';

	let { initial, ...rest }: { initial: SliderValue } & Record<string, unknown> = $props();
	// svelte-ignore state_referenced_locally
	let value = $state<SliderValue>(initial);
</script>

<div style="width: 288px">
	<Slider bind:value {...rest} />
</div>
<output data-testid="value">{JSON.stringify(value)}</output>
