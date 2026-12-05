<!-- Ported from mickadesign/fluid-functionalism registry/default/message-scroller.tsx @ 033f95e7 (MessageScrollerContent) -->
<script lang="ts">
	/** The column of rows. It is a `role="log"`, a polite live region: pass
	 *  `aria-busy` while a reply streams, so a screen reader reads the reply
	 *  once it is complete and not chunk by chunk. */
	import { cn } from '#lib/utils.js';
	import {
		useScrollerContext,
		type MessageScrollerContentProps,
	} from './message-scroller.svelte.js';

	let {
		class: className,
		children,
		ref = $bindable(null),
		...props
	}: MessageScrollerContentProps = $props();
	const { contentRef } = useScrollerContext('MessageScrollerContent');
	// Svelte: an attachment, for the callback ref.
	const register = (el: HTMLDivElement) => {
		contentRef(el);
		return () => contentRef(null);
	};
</script>

<div
	bind:this={ref}
	{@attach register}
	role="log"
	class={cn('flex flex-col', className)}
	{...props}
>
	{@render children()}
</div>
