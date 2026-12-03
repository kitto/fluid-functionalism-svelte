<!-- Fixture for tests/badge-indicator-input-group.test.ts: two fields, one bound. -->
<script lang="ts">
	import { InputGroup, InputField } from '#lib/components/ui/input-group/index.js';

	let {
		value = $bindable(''),
		onChange,
		error,
		labelHidden,
	}: {
		value?: string;
		onChange?: (value: string) => void;
		error?: string;
		labelHidden?: boolean;
	} = $props();
</script>

<InputGroup>
	<InputField index={0} label="Name" placeholder="Your name" value="" />
	<InputField
		index={1}
		label="Email"
		placeholder="you@example.com"
		bind:value
		{onChange}
		{error}
		{labelHidden}
	/>
</InputGroup>
<output data-testid="bound">{value}</output>
