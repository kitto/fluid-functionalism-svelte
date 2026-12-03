<!-- Ported from mickadesign/fluid-functionalism registry/default/code-block.tsx @ 6c7bfa59 (CodeBlock) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { useSize, typeClass } from '#lib/size-context/index.js';
	import { ScrollArea } from '#lib/components/ui/scroll-area/index.js';
	import CopyButton from './copy-button.svelte';
	import type { CodeBlockProps } from './code-block.js';

	let {
		code,
		language,
		title,
		children,
		lineNumbers = false,
		wrap = false,
		maxHeight,
		hideHeader = false,
		onCopy,
		size,
		class: className,
		ref = $bindable(null),
		...props
	}: CodeBlockProps = $props();

	const shape = useShape();
	const sizeClasses = useSize(() => size);
	const compact = $derived(sizeClasses.variant === 'compact');
	const lines = $derived(code.replace(/\n$/, '').split('\n'));
	const heading = $derived(title ?? language);
</script>

<!-- The markdown code block of the typeset sheet (`.typeset pre`), so
     a fenced block in a reply and a CodeBlock beside it are one
     design: a 7% tint of the text color and no border. The tint is
     see-through, so it holds on the page and inside a dialog alike. -->
<div
	bind:this={ref}
	class={cn(
		'relative w-full min-w-0 overflow-hidden bg-[color-mix(in_oklab,currentColor_7%,transparent)] text-foreground',
		shape.bg,
		className,
	)}
	{...props}
>
	{#if hideHeader}
		<CopyButton {code} {onCopy} class="absolute right-1.5 top-1.5 z-10" />
	{:else}
		<!-- No divider: the header sits on the same tint as the code,
		     and the body's top padding closes up under it. -->
		<div
			class={cn(
				'flex items-center justify-between gap-2 pr-1.5',
				typeClass('caption', compact ? 'compact' : 'default'),
				'pl-[1em]',
				compact ? 'h-8' : 'h-9',
			)}
		>
			<span class="min-w-0 truncate text-muted-foreground">
				{#if typeof heading === 'function'}{@render heading()}{:else}{heading}{/if}
			</span>
			<CopyButton {code} {onCopy} />
		</div>
	{/if}
	<!-- The library scrollbar, with scroll-fade on the edge that has more:
	     down when the height is capped, sideways otherwise. The viewport
	     takes keyboard focus, so the code can be scrolled without a
	     pointer. -->
	<ScrollArea
		orientation="both"
		style={maxHeight ? `--code-max-height: ${maxHeight}px` : undefined}
		viewportClassName={cn(maxHeight ? 'max-h-(--code-max-height) scroll-fade' : 'scroll-fade-x')}
	>
		<div
			class={cn(
				'w-max min-w-full font-mono',
				// The typeset pre's own type and padding: the caption role,
				// 0.75em above and below, 1em at the sides.
				'px-[1em] py-[0.75em]',
				!hideHeader && 'pt-0',
				// Without a header the copy button floats here: keep the first
				// lines clear of it.
				hideHeader && 'pr-10',
				wrap && 'w-full',
				typeClass('caption', compact ? 'compact' : 'default'),
				// Whatever pre sits inside, ours or a highlighter's, takes the
				// body's face, drops its own box, and follows `wrap`.
				'[&_pre]:m-0 [&_pre]:bg-transparent! [&_pre]:p-0 [&_pre]:[font:inherit]',
				wrap ? '[&_pre]:whitespace-pre-wrap [&_pre]:break-words' : '[&_pre]:whitespace-pre',
			)}
		>
			{#if children}
				{@render children()}
			{:else}
				<!-- prettier-ignore -->
				<pre><code>{#if lineNumbers}{#each lines as line, i (i)}<span class="flex"><span
										aria-hidden="true"
										style:width="{String(lines.length).length}ch"
										class="mr-4 shrink-0 select-none text-right tabular-nums text-muted-foreground"
										>{i + 1}</span
									><span class="min-w-0 flex-1">{line || '\n'}</span></span
								>{/each}{:else}{code}{/if}</code></pre>
			{/if}
		</div>
	</ScrollArea>
</div>
