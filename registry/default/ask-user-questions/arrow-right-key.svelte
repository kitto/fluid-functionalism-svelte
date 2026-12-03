<!-- Ported from mickadesign/fluid-functionalism registry/default/ask-user-questions.tsx @ 1f716642 (ArrowRightKey) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { useIcons, type IconComponentProps } from '#lib/icon-context/index.js';

	// The footer → icon hints at the ArrowRight key, which mobile has no
	// equivalent for, so render it desktop-only.
	// Svelte: a component of its own (React: one made in a useMemo), so the
	// Button can render it as its `trailingIcon`. It reads the icon from the
	// same icon context the flow does.
	let props: IconComponentProps = $props();
	const icons = useIcons();
	const ArrowRight = $derived(icons['arrow-right']);
</script>

<ArrowRight {...props} class={cn(props.class, 'hidden sm:block')} />
