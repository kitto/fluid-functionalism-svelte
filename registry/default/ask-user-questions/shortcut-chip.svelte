<!-- Ported from mickadesign/fluid-functionalism registry/default/ask-user-questions.tsx @ 1f716642 (ShortcutChip) -->
<script lang="ts">
	import { KeyCaps } from '#lib/key-cap/index.js';

	// ── Shortcut chip ─────────────────────────────────────────────
	// Small keycap showing the keyboard shortcut for an action, so Back (←),
	// Skip (→) and Continue (⌘↵ / ⌃↵) all read consistently. `tone="inverted"`
	// sits on the dark primary button; the default reads on quiet ghost buttons.
	// Svelte: no suppressHydrationWarning. The ⌘/⌃ glyph is platform-detected
	// at init (see isMac), so a server render shows ⌃ and a Mac client patches
	// the text on hydration.
	let { children, tone = 'default' }: { children: string; tone?: 'default' | 'inverted' } =
		$props();
</script>

<KeyCaps aria-hidden="true" keys={children} {tone} />
