<!-- Fixture for tests/switch.test.ts: a parent that owns `checked`, as the switch expects. -->
<script lang="ts">
	import { Switch } from '#lib/components/ui/switch/index.js';

	let {
		initial = false,
		follow = true,
		disabled = false,
		onToggle = () => {},
	}: {
		initial?: boolean;
		/** false: the parent ignores onToggle, so `checked` never changes. */
		follow?: boolean;
		disabled?: boolean;
		onToggle?: () => void;
	} = $props();

	// svelte-ignore state_referenced_locally
	let checked = $state(initial);
</script>

<Switch
	label="Notifications"
	{checked}
	{disabled}
	data-testid="row"
	onToggle={() => {
		onToggle();
		if (follow) checked = !checked;
	}}
/>
