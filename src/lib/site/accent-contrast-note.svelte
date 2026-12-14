<!-- Ported from mickadesign/fluid-functionalism app/components/right-panel.tsx @ d26eb157 (AccentContrastNote) -->
<script lang="ts">
	/**
	 * Warns under the Accent row when a custom color nearly vanishes against
	 * the page: focus rings are 1px of the accent. Worded and styled like a
	 * field's error caption, after the Banner's warning glyph.
	 */
	import { LOW_ACCENT_CONTRAST, contrastRatio } from '#lib/accent.js';

	let { hex, dark }: { hex: string; dark: boolean } = $props();

	/** The page background on each theme, as app.css's --surface-1. Read
	 *  as constants, not off the screen: the accent flips shade the moment the
	 *  theme does, while the painted background is still crossfading, and a
	 *  read mid-fade paired the new shade with a half-changed page. */
	const PAGE_BG = { light: '#FAFAFA', dark: '#171717' };
</script>

{#if contrastRatio(hex, PAGE_BG[dark ? 'dark' : 'light']) < LOW_ACCENT_CONTRAST}
	<p class="flex items-start gap-1.5 py-2 text-site-caption text-destructive">
		<!-- Banner's filled warning triangle, its mark cut out in the page
		     color; one caption line tall, centered on the first line. -->
		<svg
			width={14}
			height={14}
			viewBox="0 0 24 24"
			fill="none"
			aria-hidden="true"
			class="mt-px shrink-0"
		>
			<path
				d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"
				fill="currentColor"
				stroke="currentColor"
				stroke-width={1.5}
				stroke-linejoin="round"
			/>
			<path
				d="M12 9.5v3.5M12 17h.01"
				class="stroke-background"
				stroke-width={2.25}
				stroke-linecap="round"
				stroke-linejoin="round"
			/>
		</svg>
		Low contrast: Accent color will be hard to see
	</p>
{/if}
