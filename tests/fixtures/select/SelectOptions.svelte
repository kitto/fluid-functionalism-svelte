<!-- Fixture for tests/select.test.ts: items from an unkeyed list, so a new list reuses them. -->
<script lang="ts">
	import {
		Select,
		SelectTrigger,
		SelectContent,
		SelectItem,
	} from '#lib/components/ui/select/index.js';

	let { value, options }: { value?: string; options: { value: string; label: string }[] } =
		$props();
</script>

<Select {value}>
	<SelectTrigger placeholder="Pick one" />
	<SelectContent>
		<!-- eslint-disable-next-line svelte/require-each-key -->
		{#each options as option, index}
			<SelectItem {index} value={option.value}>{option.label}</SelectItem>
		{/each}
	</SelectContent>
</Select>
