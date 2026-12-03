<!-- Svelte-only fixture for tests/input-field-ref.test.ts: a bound ref on an InputField that the
	parent removes. -->
<script lang="ts">
	import { InputGroup, InputField } from '#lib/components/ui/input-group/index.js';

	let { onRef }: { onRef: (el: HTMLElement | null) => void } = $props();
	let show = $state(true);
	let ref = $state<HTMLDivElement | null>(null);
	$effect(() => onRef(ref));
</script>

<button onclick={() => (show = false)}>Remove</button>
<InputGroup>
	{#if show}
		<InputField index={0} label="Name" placeholder="Your name" value="" bind:ref />
	{/if}
</InputGroup>
