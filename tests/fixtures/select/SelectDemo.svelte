<!-- Fixture for tests/select.test.ts: a grouped Select, controlled or not. -->
<script lang="ts">
	import {
		Select,
		SelectTrigger,
		SelectContent,
		SelectItem,
		SelectGroup,
		SelectLabel,
		SelectSeparator,
	} from '#lib/components/ui/select/index.js';

	let {
		value,
		defaultValue,
		onValueChange,
	}: { value?: string; defaultValue?: string; onValueChange?: (value: string) => void } = $props();
</script>

<Select {value} {defaultValue} {onValueChange}>
	<SelectTrigger placeholder="Pick a fruit" />
	<SelectContent>
		<SelectGroup>
			<SelectLabel>Sweet</SelectLabel>
			<SelectItem index={0} value="apple">Apple</SelectItem>
			<SelectItem index={1} value="banana">Banana</SelectItem>
		</SelectGroup>
		<SelectSeparator />
		<SelectItem index={2} value="lemon">Lemon</SelectItem>
	</SelectContent>
</Select>
