<!-- Ported from mickadesign/fluid-functionalism registry/blocks/dialog-sidebar/settings-dialog.tsx @ d26eb157 (GeneralPanel) -->
<script lang="ts">
	import { InputGroup, InputField } from '#lib/components/ui/input-group/index.js';
	import {
		Select,
		SelectTrigger,
		SelectContent,
		SelectItem,
	} from '#lib/components/ui/select/index.js';
	import SettingRow from './setting-row.svelte';

	let name = $state('Acme Inc');
	let language = $state('en');
	let timezone = $state('utc+1');
</script>

<InputGroup class="w-full">
	<InputField index={0} label="Workspace name" bind:value={name} placeholder="Acme Inc" />
</InputGroup>
<div class="flex flex-col">
	<SettingRow label="Language" description="Used for the interface and emails.">
		<Select bind:value={language}>
			<SelectTrigger placeholder="Language" />
			<SelectContent>
				<SelectItem index={0} value="en">English</SelectItem>
				<SelectItem index={1} value="fr">Français</SelectItem>
				<SelectItem index={2} value="de">Deutsch</SelectItem>
				<SelectItem index={3} value="ja">日本語</SelectItem>
			</SelectContent>
		</Select>
	</SettingRow>
	<SettingRow label="Timezone" description="Dates and reminders follow it.">
		<Select bind:value={timezone}>
			<SelectTrigger placeholder="Timezone" />
			<SelectContent>
				<SelectItem index={0} value="utc-8">(UTC−8) Pacific</SelectItem>
				<SelectItem index={1} value="utc-5">(UTC−5) Eastern</SelectItem>
				<SelectItem index={2} value="utc+0">(UTC+0) London</SelectItem>
				<SelectItem index={3} value="utc+1">(UTC+1) Paris</SelectItem>
				<SelectItem index={4} value="utc+9">(UTC+9) Tokyo</SelectItem>
			</SelectContent>
		</Select>
	</SettingRow>
</div>
