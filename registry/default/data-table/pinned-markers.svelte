<!-- Ported from mickadesign/fluid-functionalism registry/default/data-table.tsx @ 6c7bfa59 (PinnedMarkers) -->
<script lang="ts">
	import type { Snippet } from 'svelte';

	/** The carried box and grip over frozen columns. They draw over the row's
	 *  own, so each steps aside wherever the row shows its own instead (the
	 *  darker border or grip): the pointer on the box or the grip, or keyboard
	 *  focus in the row. Read from the DOM on pointer and focus events, never
	 *  from state: those fire far more often than the highlight moves. */
	let {
		index,
		wrap,
		children,
	}: { index: number; wrap: HTMLElement | null; children: Snippet } = $props();
	let ref = $state<HTMLSpanElement | null>(null);
	$effect(() => {
		const el = ref;
		if (!el || !wrap) return;
		const root = wrap;
		const update = () => {
			const tr = root.querySelector<HTMLElement>(`tbody tr[data-fluid-hover-index="${index}"]`);
			const focused =
				!!tr && (tr.matches(':focus-visible') || !!tr.querySelector(':focus-visible'));
			el.toggleAttribute('data-own-box', focused || !!tr?.querySelector('[data-select-hit]:hover'));
			el.toggleAttribute('data-own-grip', !!tr?.querySelector('[data-row-handle]:hover'));
		};
		update();
		// On focusout the focus has already left (and lands with focusin).
		const events = ['pointerover', 'pointerout', 'focusin', 'focusout'] as const;
		events.forEach((type) => root.addEventListener(type, update));
		return () => events.forEach((type) => root.removeEventListener(type, update));
	});
</script>

<span bind:this={ref} class="group/carry absolute inset-0">
	{@render children()}
</span>
