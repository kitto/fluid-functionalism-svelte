<!-- Ported from mickadesign/fluid-functionalism registry/default/message-scroller.tsx @ d26eb157 (MessageScrollerButton) -->
<script lang="ts">
	/** Back to the end. Mounted only while there is somewhere to go. */
	import { cn } from '#lib/utils.js';
	import { spring } from '#lib/springs.js';
	import { motion, motionStyle, presence, type MotionProps } from '#lib/motion/index.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { useSize } from '#lib/size-context/index.js';
	import {
		useScrollerContext,
		type MessageScrollerButtonProps,
	} from './message-scroller.svelte.js';

	let {
		label = 'Scroll to latest',
		class: className,
		onclick,
		...props
	}: MessageScrollerButtonProps = $props();
	const ctx = useScrollerContext('MessageScrollerButton');
	const icons = useIcons();
	const ArrowDown = $derived(icons['arrow-down']);
	const sizeClasses = useSize();
	const compact = $derived(sizeClasses.variant === 'compact');

	// AnimatePresence initial={false}: a button there on the first render
	// skips its entrance. Svelte: a flag set once mounted.
	let mounted = false;
	$effect(() => {
		mounted = true;
	});
	const buttonMotion = (): MotionProps => ({
		initial: mounted ? { opacity: 0, scale: 0.9, y: 4 } : false,
		animate: { opacity: 1, scale: 1, y: 0 },
		transition: spring.moderate,
	});
</script>

{#if !ctx.atEnd}
	<div
		class="pointer-events-none absolute inset-x-0 bottom-3 z-10 flex justify-center"
		style={motionStyle(buttonMotion)}
		{@attach motion(buttonMotion)}
		out:presence={{
			exit: { opacity: 0, scale: 0.9, y: 4, transition: spring.moderate.exit },
		}}
	>
		<button
			type="button"
			aria-label={label}
			onclick={(event) => {
				onclick?.(event);
				if (!event.defaultPrevented) ctx.scrollToEnd();
			}}
			class={cn(
				'pointer-events-auto grid cursor-pointer place-items-center rounded-full border border-border bg-background text-muted-foreground shadow-sm outline-none',
				'transition-[color,background-color,scale] duration-80 hover:bg-hover hover:text-foreground active:scale-[0.96]',
				'focus-visible:ring-1 focus-visible:ring-[color:var(--focus-ring,#6B97FF)]',
				compact ? 'size-7' : 'size-9',
				className,
			)}
			{...props}
		>
			<ArrowDown size={compact ? 14 : 16} strokeWidth={1.5} />
		</button>
	</div>
{/if}
