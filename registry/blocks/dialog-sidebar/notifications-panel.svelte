<!-- Ported from mickadesign/fluid-functionalism registry/blocks/dialog-sidebar/settings-dialog.tsx @ 6c7bfa59 (NotificationsPanel) -->
<script lang="ts">
	import { Switch } from '#lib/components/ui/switch/index.js';
	import { SWITCH_LABEL_HIDDEN } from './settings-dialog.js';
	import SettingRow from './setting-row.svelte';

	let digest = $state(true);
	let mentions = $state(true);
	let updates = $state(false);
</script>

<div class="flex flex-col">
	<SettingRow label="Daily digest" description="One email each morning with what changed.">
		<Switch
			class={SWITCH_LABEL_HIDDEN}
			label="Daily digest"
			checked={digest}
			onToggle={() => (digest = !digest)}
		/>
	</SettingRow>
	<SettingRow label="Mentions" description="When someone @-mentions you.">
		<Switch
			class={SWITCH_LABEL_HIDDEN}
			label="Mentions"
			checked={mentions}
			onToggle={() => (mentions = !mentions)}
		/>
	</SettingRow>
	<SettingRow label="Product updates" description="New features, once a month at most.">
		<Switch
			class={SWITCH_LABEL_HIDDEN}
			label="Product updates"
			checked={updates}
			onToggle={() => (updates = !updates)}
		/>
	</SettingRow>
</div>
