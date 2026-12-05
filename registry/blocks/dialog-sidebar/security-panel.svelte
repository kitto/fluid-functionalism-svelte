<!-- Ported from mickadesign/fluid-functionalism registry/blocks/dialog-sidebar/settings-dialog.tsx @ 033f95e7 (SecurityPanel) -->
<script lang="ts">
	import { Switch } from '#lib/components/ui/switch/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { SWITCH_LABEL_HIDDEN } from './settings-dialog.js';
	import SettingRow from './setting-row.svelte';

	let twoFactor = $state(true);
	let alerts = $state(true);
</script>

<div class="flex flex-col">
	<SettingRow
		label="Two-factor authentication"
		description="A code from your authenticator app at sign-in."
	>
		<Switch
			class={SWITCH_LABEL_HIDDEN}
			label="Two-factor authentication"
			checked={twoFactor}
			onToggle={() => (twoFactor = !twoFactor)}
		/>
	</SettingRow>
	<SettingRow label="New sign-in alerts" description="Email when a new device signs in.">
		<Switch
			class={SWITCH_LABEL_HIDDEN}
			label="New sign-in alerts"
			checked={alerts}
			onToggle={() => (alerts = !alerts)}
		/>
	</SettingRow>
	<SettingRow label="Active sessions" description="3 devices are signed in right now.">
		<Button variant="secondary" size="sm">Sign out everywhere</Button>
	</SettingRow>
</div>
