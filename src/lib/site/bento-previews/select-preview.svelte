<!-- Ported from mickadesign/fluid-functionalism app/components/bento-previews.tsx @ 033f95e7 (SelectPreview) -->
<script lang="ts">
	import {
		Select,
		SelectTrigger,
		SelectContent,
		SelectItem,
	} from '#lib/components/ui/select/index.js';
	import { SELECT_DEFAULT, SELECT_PLACEHOLDER, SELECT_ROLES } from '../demo-data.js';

	let value = $state<string>(SELECT_DEFAULT);
</script>

<div class="w-full max-w-[280px]">
	<Select {value} onValueChange={(v: string) => (value = v)}>
		<SelectTrigger placeholder={SELECT_PLACEHOLDER} variant="bordered" />
		<SelectContent>
			{#each SELECT_ROLES as role, i (role)}
				<SelectItem index={i} value={role}>{role}</SelectItem>
			{/each}
		</SelectContent>
	</Select>
</div>
