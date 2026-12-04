<!-- Ported from mickadesign/fluid-functionalism registry/default/command-menu.tsx @ 6c7bfa59 (CommandMenuShortcut) -->
<script lang="ts" module>
	import type { HTMLAttributes } from 'svelte/elements';

	export interface CommandMenuShortcutProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
		/** The combo, in the trigger syntax (`"mod+p"`) or pre-formatted (`"⌘P"`).
		 *  A list draws each entry as its own cap: `["up", "down"]`. */
		keys: string | readonly string[];
		ref?: HTMLElement | null;
	}
</script>

<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { KeyCaps } from '#lib/key-cap/index.js';
	import { formatShortcut, useIsMac } from './command-menu.svelte.js';

	// ---------------------------------------------------------------------------
	// CommandMenuShortcut — the caps at a row's trailing edge.
	// ---------------------------------------------------------------------------

	let {
		keys,
		class: className,
		ref = $bindable(null),
		...props
	}: CommandMenuShortcutProps = $props();

	const mac = $derived.by(useIsMac());
	const caps = $derived(
		(typeof keys === 'string' ? [keys] : keys).flatMap((k) => formatShortcut(k, mac)),
	);
</script>

<KeyCaps
	bind:ref
	keys={caps}
	data-slot="command-menu-shortcut"
	class={cn('ml-auto align-middle', className)}
	{...props}
/>
