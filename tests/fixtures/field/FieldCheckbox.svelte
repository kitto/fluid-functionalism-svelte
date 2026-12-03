<script lang="ts">
	import { Field, FieldDescription } from '#lib/components/ui/field/index.js';
	import { Checkbox } from '#lib/components/ui/checkbox/index.js';
</script>

<Field orientation="horizontal">
	<Checkbox id="news" aria-label="Newsletter" />
	<FieldDescription>Once a month.</FieldDescription>
</Field>
