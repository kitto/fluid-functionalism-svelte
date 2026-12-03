<script lang="ts">
	import {
		Field,
		FieldDescription,
		FieldError,
		FieldLabel,
	} from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
</script>

<Field data-invalid>
	<FieldLabel for="email">Email</FieldLabel>
	<Input id="email" aria-invalid />
	<FieldDescription>We only send your ticket.</FieldDescription>
	<FieldError>Enter a valid email address</FieldError>
</Field>
