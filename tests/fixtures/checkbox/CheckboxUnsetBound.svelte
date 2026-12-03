<script lang="ts">
	import { Checkbox } from '#lib/components/ui/checkbox/index.js';

	let checked = $state<boolean | undefined>();
</script>

<Checkbox aria-label="Unset" bind:checked />
<output data-testid="state">{String(checked)}</output>
