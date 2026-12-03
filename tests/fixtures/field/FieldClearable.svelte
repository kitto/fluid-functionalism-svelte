<script lang="ts">
	import { Field, FieldError, FieldLabel } from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';

	let error = $state('Required');
</script>

<p id="hint">Outside hint</p>
<Field>
	<FieldLabel for="name">Name</FieldLabel>
	<Input id="name" aria-describedby="hint" />
	{#if error}<FieldError>{error}</FieldError>{/if}
</Field>
<button onclick={() => (error = '')}>Clear</button>
