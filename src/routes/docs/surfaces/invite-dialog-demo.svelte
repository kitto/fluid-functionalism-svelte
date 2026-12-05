<!-- Ported from mickadesign/fluid-functionalism app/docs/surfaces/page.tsx @ 033f95e7 (InviteDialogDemo) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { Dropdown } from '#lib/components/ui/dropdown/index.js';
	import DarkPreview from './dark-preview.svelte';
	import InviteDialogShell from './invite-dialog-shell.svelte';
	import RoleItem from './role-item.svelte';
	import SolutionAnnotations from './solution-annotations.svelte';
	import { ROLES, demoRadius } from './surfaces.js';
	import { INVITE_DIALOG_CODE } from './code.js';

	const shape = useShape();
	const radius = $derived(demoRadius(shape.variant));
	const icons = useIcons();
	let containerEl = $state<HTMLDivElement | null>(null);
	let dialogEl = $state<HTMLDivElement | null>(null);
	let menuEl = $state<HTMLDivElement | null>(null);
</script>

{#snippet roleMenu()}
	<div class="-mt-px">
		<Dropdown bind:ref={menuEl} checkedIndex={1} class="!w-full">
			{#each ROLES as role, i (role.label)}
				<RoleItem
					index={i}
					icon={icons[role.icon]}
					label={role.label}
					description={role.description}
					checked={i === 1}
				/>
			{/each}
		</Dropdown>
	</div>
{/snippet}

<DarkPreview code={INVITE_DIALOG_CODE} padding="compact">
	<div
		bind:this={containerEl}
		class={cn(
			'dark relative w-full overflow-hidden min-h-[640px] flex items-center justify-center p-6 bg-background',
			radius.panel,
		)}
	>
		<InviteDialogShell
			bind:ref={dialogEl}
			class="relative w-full max-w-[320px] p-6 flex flex-col gap-5"
			menu={roleMenu}
		/>

		<SolutionAnnotations
			container={() => containerEl}
			dialog={() => dialogEl}
			dropdown={() => menuEl}
		/>
	</div>
</DarkPreview>
