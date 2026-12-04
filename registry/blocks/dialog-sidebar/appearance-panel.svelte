<!-- Ported from mickadesign/fluid-functionalism registry/blocks/dialog-sidebar/settings-dialog.tsx @ 6c7bfa59 (AppearancePanel) -->
<script lang="ts">
	import {
		Select,
		SelectTrigger,
		SelectContent,
		SelectItem,
	} from '#lib/components/ui/select/index.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import SettingRow from './setting-row.svelte';

	const icons = useIcons();
	let theme = $state('system');
	let density = $state('default');
</script>

<div class="flex flex-col">
	<SettingRow label="Theme" description="Follows the system unless you pick one.">
		<Select bind:value={theme}>
			<SelectTrigger placeholder="Theme" />
			<SelectContent>
				<SelectItem index={0} value="system" icon={icons.monitor}>System</SelectItem>
				<SelectItem index={1} value="light" icon={icons.sun}>Light</SelectItem>
				<SelectItem index={2} value="dark" icon={icons.moon}>Dark</SelectItem>
			</SelectContent>
		</Select>
	</SettingRow>
	<SettingRow label="Density" description="Row height across lists and tables.">
		<Select bind:value={density}>
			<SelectTrigger placeholder="Density" />
			<SelectContent>
				<SelectItem index={0} value="default">Default</SelectItem>
				<SelectItem index={1} value="compact">Compact</SelectItem>
			</SelectContent>
		</Select>
	</SettingRow>
</div>
