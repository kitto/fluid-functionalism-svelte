<!-- Ported from mickadesign/fluid-functionalism app/components/bento-previews.tsx @ 6c7bfa59 (InputGroupPreview) -->
<script lang="ts">
	import { InputGroup, InputField } from '#lib/components/ui/input-group/index.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { INPUT_FIELDS } from '../demo-data.js';

	const icons = useIcons();
	let values = $state<Record<string, string>>({});
</script>

<div class="w-full max-w-[320px]">
	<InputGroup>
		{#each INPUT_FIELDS as field, i (field.key)}
			<InputField
				index={i}
				label={field.label}
				placeholder={field.placeholder}
				icon={icons[field.icon]}
				value={values[field.key] ?? ''}
				onChange={(v: string) => (values = { ...values, [field.key]: v })}
			/>
		{/each}
	</InputGroup>
</div>
