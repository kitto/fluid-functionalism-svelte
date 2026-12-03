<script lang="ts">
	import { Field, FieldLabel } from '#lib/components/ui/field/index.js';
	import { Checkbox } from '#lib/components/ui/checkbox/index.js';

	let { variant }: { variant: 'card' | 'label' | 'plain' } = $props();
</script>

{#if variant === 'card'}
	<FieldLabel for="gpu">
		<Field orientation="horizontal">
			<Checkbox id="gpu" aria-label="GPU workers" />
		</Field>
	</FieldLabel>
{:else if variant === 'label'}
	<FieldLabel>
		<Checkbox aria-label="Remember me" /> Remember me
	</FieldLabel>
{:else}
	<Field orientation="horizontal">
		<Checkbox id="terms" aria-label="Terms" />
	</Field>
{/if}
