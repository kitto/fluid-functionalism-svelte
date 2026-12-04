<!-- Ported from mickadesign/fluid-functionalism app/components/sidebar-layout.tsx @ 6c7bfa59 (SidebarShortcutToast) -->
<script lang="ts">
	// The "[" key's toast: the sidebar provider owns the key, so this watches
	// for the press and the open state it changes, like the settings toasts.
	import { inKeyboardScope } from '#lib/keyboard-scope.js';
	import { useSidebar } from '#lib/components/ui/sidebar/index.js';
	import { showShortcutToast } from '#lib/docs/settings-toast.js';

	const sidebar = useSidebar();
	let pendingAt: number | null = null;

	function onKeyDown(e: KeyboardEvent) {
		// Keys typed in a preview belong to the component in it.
		if (inKeyboardScope(e.target)) return;
		if (e.key !== '[') return;
		if (e.metaKey || e.ctrlKey || e.altKey) return;
		const target = e.target instanceof HTMLElement ? e.target : null;
		if (target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA' || target?.isContentEditable)
			return;
		pendingAt = e.timeStamp;
	}

	let prevOpen: boolean | null = null;
	$effect(() => {
		const open = sidebar.open;
		const prev = prevOpen;
		prevOpen = open;
		if (prev === null || prev === open) return;
		const at = pendingAt;
		if (at === null || performance.now() - at > 300) return;
		pendingAt = null;
		showShortcutToast('[', open ? 'Sidebar expanded' : 'Sidebar collapsed');
	});
</script>

<svelte:document onkeydown={onKeyDown} />
