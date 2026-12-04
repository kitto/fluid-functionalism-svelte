<!-- Ported from mickadesign/fluid-functionalism registry/default/banner.tsx @ 6c7bfa59 (StatusGlyph) -->
<script lang="ts">
	// ── Status glyphs ────────────────────────────────────────
	// The 4 colored statuses get filled shapes with the mark cut out in the page
	// color: a solid shape carries the status color at 16–20px far better than a
	// 1.5px outline. Drawn here rather than taken from the icon set so they stay
	// filled whatever icon library the app uses. The neutral default carries no
	// status, so it takes the icon set's regular outline info icon instead.
	import type { ColoredStatus } from './banner.svelte.js';

	let { status, size }: { status: ColoredStatus; size: number } = $props();
</script>

<svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" class="shrink-0">
	{#if status === 'warning'}
		<path
			d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"
			fill="currentColor"
			stroke="currentColor"
			stroke-width={1.5}
			stroke-linejoin="round"
		/>
	{:else}
		<circle cx="12" cy="12" r="10.5" fill="currentColor" />
	{/if}
	<g class="stroke-background" stroke-width={2.25} stroke-linecap="round" stroke-linejoin="round">
		{#if status === 'success'}
			<path d="m8.5 12.25 2.5 2.5 4.5-5" />
		{:else if status === 'warning'}
			<path d="M12 9.5v3.5M12 17h.01" />
		{:else if status === 'error'}
			<path d="M12 7.5v5M12 16.5h.01" />
		{:else}
			<path d="M12 16.5v-5M12 7.5h.01" />
		{/if}
	</g>
</svg>
