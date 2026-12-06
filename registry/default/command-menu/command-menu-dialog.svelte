<!-- Ported from mickadesign/fluid-functionalism registry/default/command-menu.tsx @ 033f95e7 (CommandMenuDialog) -->
<script lang="ts" module>
	import type { Snippet } from 'svelte';

	export interface CommandMenuDialogProps {
		open?: boolean;
		defaultOpen?: boolean;
		onOpenChange?: (open: boolean) => void;
		/** The combo that toggles the dialog from anywhere on the page, in the
		 *  shortcut syntax. `null` binds nothing. @default "mod+k" */
		shortcut?: string | null;
		/** Focus must be inside this element for the combo to open the dialog:
		 *  for a demo or a pane that must not take an app-wide combo from the
		 *  palette mounted at the root. Closing on the combo works from anywhere.
		 *  Svelte: a getter for the element (React: a ref). */
		shortcutScope?: () => HTMLElement | null | undefined;
		/** Read to screen readers as the dialog's name. @default "Command menu" */
		title?: string;
		/** @default "Search for a command to run." */
		description?: string;
		/** Traps focus and locks page scroll while open. @default true */
		modal?: boolean;
		/** Portal target, for scoping the dialog to a region (see Dialog). */
		container?: HTMLElement | null;
		/** Merged onto the dialog panel. */
		class?: string;
		children: Snippet;
	}
</script>

<script lang="ts">
	import { untrack } from 'svelte';
	import { cn } from '#lib/utils.js';
	import {
		Dialog,
		DialogContent,
		DialogTitle,
		DialogDescription,
	} from '#lib/components/ui/dialog/index.js';
	import {
		comboKey,
		hasModifier,
		isEditable,
		matchesShortcut,
		mountedDialogs,
		parseShortcut,
		setCommandMenuDialogContext,
	} from './command-menu.svelte.js';

	// ---------------------------------------------------------------------------
	// CommandMenuDialog — the modal shell, opened by a global shortcut.
	// ---------------------------------------------------------------------------

	let {
		open: openProp,
		defaultOpen = false,
		onOpenChange,
		shortcut = 'mod+k',
		shortcutScope,
		title = 'Command menu',
		description = 'Search for a command to run.',
		modal,
		container,
		class: className,
		children,
	}: CommandMenuDialogProps = $props();

	let internalOpen = $state(untrack(() => defaultOpen));
	const open = $derived(openProp ?? internalOpen);
	// Where the dialog sits in the page (its content is portalled), so an
	// app-wide palette can tell a keyboard scope it's outside of.
	let anchor: HTMLSpanElement | null = null;

	// Svelte: props are read live, so `setOpen` keeps one identity for the dialog's life
	// without the refs upstream refreshes after each commit: the listener below must not
	// re-register on every toggle, which would move the dialog to the end of the peer list,
	// changing which dialog answers a shared combo with each click.
	const setOpen = (next: boolean) => {
		if (untrack(() => openProp) === undefined) internalOpen = next;
		untrack(() => onOpenChange)?.(next);
	};

	$effect(() => {
		if (!shortcut) return;
		const parsed = parseShortcut(shortcut);
		if (parsed.key === '') return;
		const combo = comboKey(parsed);
		const entry = {
			combo,
			isOpen: () => untrack(() => open),
			inScope: () => {
				const scope = untrack(() => shortcutScope)?.();
				if (scope) return scope.contains(document.activeElement);
				// Without a scope it answers everywhere, except inside a keyboard
				// scope (an embedded preview marked data-keyboard-scope) it sits
				// outside of: there the keys belong to what's in the scope.
				const keyScope = document.activeElement?.closest('[data-keyboard-scope]');
				return !keyScope || !!(anchor && keyScope.contains(anchor));
			},
		};
		mountedDialogs.push(entry);
		const onKeyDown = (e: KeyboardEvent) => {
			if (e.repeat || e.defaultPrevented) return;
			if (!matchesShortcut(e, parsed)) return;
			// A bare key stays out of fields; a modifier combo fires anywhere.
			if (!hasModifier(parsed) && isEditable(e.target)) return;
			const peers = mountedDialogs.filter((d) => d.combo === combo);
			const answers =
				peers.find((d) => d.isOpen()) ??
				peers
					.slice()
					.reverse()
					.find((d) => d.inScope());
			if (answers !== entry) return;
			e.preventDefault();
			setOpen(!entry.isOpen());
		};
		window.addEventListener('keydown', onKeyDown);
		return () => {
			window.removeEventListener('keydown', onKeyDown);
			const i = mountedDialogs.indexOf(entry);
			if (i !== -1) mountedDialogs.splice(i, 1);
		};
	});

	setCommandMenuDialogContext({ close: () => setOpen(false) });
</script>

<span bind:this={anchor} hidden></span>
<Dialog {open} onOpenChange={setOpen} {modal}>
	<!-- Opens centered at its cap and keeps that top edge: the top is where
	     a panel at the cap height, min(440px, 76dvh), sits centered, so
	     the field stays put while the rows under it filter down. Below
	     580px of height the cap is 76dvh and the top lands on 12dvh. -->
	<DialogContent
		size="lg"
		{container}
		showCloseButton={false}
		position="top"
		class={cn(
			'top-[max(12dvh,calc(50dvh-220px))] flex max-h-[min(440px,76dvh)] flex-col overflow-hidden p-0',
			className,
		)}
	>
		<DialogTitle class="sr-only">{title}</DialogTitle>
		<DialogDescription class="sr-only">{description}</DialogDescription>
		{@render children()}
	</DialogContent>
</Dialog>
