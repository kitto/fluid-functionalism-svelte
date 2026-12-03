<!-- Fixture for tests/select.test.ts: a Select whose value is bound. -->
<script lang="ts">
	import {
		Select,
		SelectTrigger,
		SelectContent,
		SelectItem,
	} from '#lib/components/ui/select/index.js';

	let { initial }: { initial?: string } = $props();
	// svelte-ignore state_referenced_locally
	let value = $state(initial);
</script>

<Select bind:value>
	<SelectTrigger placeholder="Pick one" />
	<SelectContent>
		<SelectItem index={0} value="apple">Apple</SelectItem>
		<SelectItem index={1} value="banana">Banana</SelectItem>
	</SelectContent>
</Select>
<output data-testid="bound">{value ?? 'unset'}</output>
