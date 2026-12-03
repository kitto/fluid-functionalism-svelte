<script lang="ts">
	import { Checkbox } from '#lib/components/ui/checkbox/index.js';

	let {
		checked = $bindable(false),
		indeterminate = false,
		onCheckedChange,
	}: {
		checked?: boolean;
		indeterminate?: boolean;
		onCheckedChange?: (checked: boolean) => void;
	} = $props();
</script>

<Checkbox aria-label="Bound" bind:checked {indeterminate} {onCheckedChange} />
<Checkbox aria-label="Free" defaultChecked />
<output data-testid="state">{checked}</output>
