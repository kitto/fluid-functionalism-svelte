<!-- Ported from mickadesign/fluid-functionalism registry/default/chat-message.tsx @ d26eb157 (ChatMessage) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { spring } from '#lib/springs.js';
	import {
		layoutPosition,
		motion,
		inlineStyle,
		motionStyle,
		type MotionProps,
	} from '#lib/motion/index.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { typeClass, useSize } from '#lib/size-context/index.js';
	import { useTouchPrimary } from '#lib/hooks/use-touch-primary.svelte.js';
	import { FileThumbnail } from '#lib/components/ui/file-thumbnail/index.js';
	import type { ChatMessageProps } from './chat-message.js';

	// ─── ChatMessage ──────────────────────────────────────────────────────────
	// A single transcript entry with baked-in entrance + layout motion. Pairs with
	// InputMessage's onSend: render one per sent/received message. `layout="position"`
	// lets earlier messages slide up smoothly when a new one is appended.
	// Messages already sent when the transcript first renders shouldn't play the
	// entrance: wrap the list in <AnimatePresence initial={false}> and only the
	// ones added later animate in.
	// Svelte: pass `initial={false}` to those messages instead.
	let {
		from,
		files,
		thumbnailSize = 64,
		time,
		actions,
		children,
		size,
		initial,
		animate,
		transition,
		class: className,
		style,
		ref = $bindable(null),
		...props
	}: ChatMessageProps = $props();

	const shape = useShape();
	const sizeClasses = useSize(() => size);
	const compact = $derived(sizeClasses.variant === 'compact');
	const isUser = $derived(from === 'user');
	// Hover-reveal is unreachable on touch — keep the meta row visible there.
	const isTouch = useTouchPrimary();
	// Timestamps are a user-message affordance; assistant replies show actions only.
	const showTime = $derived(isUser && time != null);
	// Layout motion waits for the entrance to finish. Page load still moves
	// things (the column settles to its width, fonts swap), and a message
	// mid-entrance would glide sideways on top of its own rise.
	let entered = $state(false);
	const slide = layoutPosition(() => ({ transition: transition ?? spring.moderate }));
	const bubbleMotion = (): MotionProps => ({
		initial: initial ?? { opacity: 0, y: 8, scale: 0.96 },
		animate: animate ?? { opacity: 1, y: 0, scale: 1 },
		transition: transition ?? spring.moderate,
		onAnimationComplete: () => (entered = true),
	});
	// Svelte: the server's first frame, made once (PORTING.md, Motion); later changes to the
	// caller's `style` go through inlineStyle.
	const bubbleMotionStyle = motionStyle(bubbleMotion, () => style);
</script>

<div
	bind:this={ref}
	style={bubbleMotionStyle}
	{@attach inlineStyle(() => style)}
	{@attach motion(bubbleMotion)}
	{@attach entered && slide}
	style:transform-origin={isUser ? 'bottom right' : 'bottom left'}
	class={cn(
		'group flex max-w-[80%] flex-col gap-1.5',
		isUser ? 'items-end self-end' : 'items-start self-start',
		className,
	)}
	{...props}
>
	{#if files && files.length > 0}
		<div class={cn('flex flex-wrap gap-1.5', isUser ? 'justify-end' : 'justify-start')}>
			{#each files as file, i ('url' in file ? `${file.url}-${i}` : `${file.name}-${file.size}-${file.lastModified}-${i}`)}
				<FileThumbnail {file} size={thumbnailSize} />
			{/each}
		</div>
	{/if}
	{#if children}
		<div
			class={cn(
				'whitespace-pre-wrap break-words',
				compact ? 'py-1.5' : 'py-2',
				typeClass('subtitle', compact ? 'compact' : 'default'),
				// User keeps the bubble chrome (rounded fill + horizontal padding);
				// the assistant reply is flush-left plain text with no background.
				isUser
					? cn(
							shape.bg,
							compact ? 'px-3' : 'px-3.5',
							// `text-pretty` is reserved for settled user bubbles. On the
							// assistant reply it's left off on purpose: `text-wrap: pretty`
							// re-balances the last lines on every content change, so a
							// word-by-word stream visibly reflows earlier words to new
							// lines. Default (normal) wrapping appends left-to-right and
							// stays put as the text grows.
							'text-pretty bg-[color-mix(in_oklab,var(--accent),var(--background)_45%)] text-foreground',
						)
					: 'text-foreground',
			)}
		>
			{@render children()}
		</div>
	{/if}
	{#if showTime || actions != null}
		<!-- Meta row: timestamp + icon-only actions. Always rendered (so it
		     reserves its height and the gap between bubbles never shifts) but
		     hidden until the message is hovered or an action is focused.
		     The timestamp is a user-message affordance only — assistant replies
		     show their actions alone. User rows read date → icons left-to-right. -->
		<div
			class={cn(
				'flex items-center gap-2 px-1 text-muted-foreground select-none',
				typeClass('caption', compact ? 'compact' : 'default'),
				!isTouch() && [
					'opacity-0 pointer-events-none transition-opacity duration-150',
					'group-hover:opacity-100 group-hover:pointer-events-auto',
					'group-focus-within:opacity-100 group-focus-within:pointer-events-auto',
				],
			)}
		>
			{#if showTime}
				<span class="tabular-nums"
					>{#if typeof time === 'string'}{time}{:else}{@render time?.()}{/if}</span
				>
			{/if}
			{#if actions != null}
				<span class="flex items-center gap-0.5">{@render actions()}</span>
			{/if}
		</div>
	{/if}
</div>
