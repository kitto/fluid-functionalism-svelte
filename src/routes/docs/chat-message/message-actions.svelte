<!-- Ported from mickadesign/fluid-functionalism app/docs/chat-message/page.tsx @ 033f95e7 (MessageActions) -->
<script lang="ts">
	// Icon-only action buttons for the hover-revealed meta row. Assistant replies
	// get copy + regenerate; user messages get copy + edit. Illustrative only —
	// the buttons carry no behaviour in the docs demo.
	import { useIcons } from '#lib/icon-context/index.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { cn } from '#lib/utils.js';

	let { from }: { from: 'user' | 'assistant' } = $props();
	const shape = useShape();
	const icons = useIcons();
	const CopyIcon = $derived(icons.copy);
	const SecondIcon = $derived(from === 'user' ? icons.pencil : icons['rotate-ccw']);
	const btn = $derived(
		cn(
			'inline-flex size-6 items-center justify-center text-muted-foreground hover:text-foreground hover:bg-hover transition-colors duration-100 cursor-pointer outline-none focus-visible:ring-1 focus-visible:ring-[color:var(--focus-ring,#6B97FF)]',
			shape.button,
		),
	);
</script>

<button type="button" aria-label="Copy message" class={btn}>
	<CopyIcon size={13} strokeWidth={1.5} />
</button>
<button
	type="button"
	aria-label={from === 'user' ? 'Edit message' : 'Regenerate response'}
	class={btn}
>
	<SecondIcon size={13} strokeWidth={1.5} />
</button>
