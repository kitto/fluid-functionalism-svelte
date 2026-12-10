<!-- Ported from mickadesign/fluid-functionalism registry/blocks/dialog-sidebar/settings-dialog.tsx @ d26eb157 (MembersPanel) -->
<script lang="ts">
	import {
		Select,
		SelectTrigger,
		SelectContent,
		SelectItem,
	} from '#lib/components/ui/select/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { MEMBERS } from './settings-dialog.js';
	import SettingRow from './setting-row.svelte';

	let roles = $state<Record<string, string>>(
		Object.fromEntries(MEMBERS.map((m) => [m.email, m.role])),
	);
</script>

<div class="flex flex-col">
	{#each MEMBERS as m (m.email)}
		<SettingRow label={m.name} description={m.email}>
			<Select bind:value={roles[m.email]}>
				<SelectTrigger placeholder="Role" variant="borderless" />
				<SelectContent>
					<SelectItem index={0} value="owner">Owner</SelectItem>
					<SelectItem index={1} value="admin">Admin</SelectItem>
					<SelectItem index={2} value="member">Member</SelectItem>
				</SelectContent>
			</Select>
		</SettingRow>
	{/each}
	<div class="pt-4">
		<Button variant="secondary" size="sm">Invite people</Button>
	</div>
</div>
