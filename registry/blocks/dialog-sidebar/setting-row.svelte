<!-- Ported from mickadesign/fluid-functionalism registry/blocks/dialog-sidebar/settings-dialog.tsx @ 6c7bfa59 (SettingRow) -->
<script lang="ts">
	// ---------------------------------------------------------------------------
	// Section panels — placeholder settings built from the library's controls.
	// Swap for your own; each row is a label + description on the left and a
	// control on the right.
	// ---------------------------------------------------------------------------
	import type { Snippet } from 'svelte';
	import { cn } from '#lib/utils.js';

	let {
		label,
		description,
		children,
		class: className,
	}: { label: string; description?: string; children: Snippet; class?: string } = $props();
</script>

<div
	class={cn(
		'flex items-center justify-between gap-6 border-b border-border/60 py-4 last:border-b-0',
		className,
	)}
>
	<div class="flex min-w-0 flex-col gap-0.5">
		<span class="text-[length:var(--fs-body,13px)] leading-[var(--lh-body,20px)] text-foreground"
			>{label}</span
		>
		{#if description}
			<span
				class="text-[length:var(--fs-caption,12px)] leading-[var(--lh-caption,16px)] text-muted-foreground"
				>{description}</span
			>
		{/if}
	</div>
	<div class="shrink-0">{@render children()}</div>
</div>
