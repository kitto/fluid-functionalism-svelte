<!-- Ported from mickadesign/fluid-functionalism registry/default/code-block.tsx @ 033f95e7 (CopyButton) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { motion, motionStyle, type MotionProps } from '#lib/motion/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Tooltip } from '#lib/components/ui/tooltip/index.js';
	import { ENTER, HIDDEN, LEAVE, SHOWN, copyText } from './code-block.js';

	let {
		code,
		onCopy,
		class: className,
	}: { code: string; onCopy?: () => void; class?: string } = $props();

	const icons = useIcons();
	const CopyIcon = $derived(icons.copy);
	// Whether the result shows. What it shows is `result`, written only by a
	// copy, so a failed copy stays a red x all the way through its fade out.
	let shown = $state(false);
	let result = $state<'copied' | 'error'>('copied');
	// Keys the result glyph, so copying again replays the draw.
	let count = $state(0);
	let timeout: ReturnType<typeof setTimeout> | null = null;

	$effect(() => () => {
		if (timeout) clearTimeout(timeout);
	});

	const handleCopy = async () => {
		const ok = await copyText(code);
		result = ok ? 'copied' : 'error';
		shown = true;
		count += 1;
		if (ok) onCopy?.();
		if (timeout) clearTimeout(timeout);
		timeout = setTimeout(() => (shown = false), 2000);
	};

	const idle = $derived(!shown);
	const failed = $derived(result === 'error');
	const outcome = $derived(failed ? 'Copy failed' : 'Copied');
	const copyIconMotion = (): MotionProps => ({
		initial: false,
		animate: idle ? SHOWN : HIDDEN,
		transition: idle ? ENTER : LEAVE,
	});
	const checkIconMotion = (): MotionProps => ({
		initial: false,
		animate: idle ? HIDDEN : SHOWN,
		transition: idle ? LEAVE : ENTER,
	});
</script>

<Tooltip content={idle ? 'Copy' : outcome}>
	{#snippet children(props)}
		<!-- The name stays "Copy": the result is announced from the live region. -->
		<Button
			{...props}
			type="button"
			variant="ghost"
			size="icon-compact"
			aria-label="Copy code"
			onclick={handleCopy}
			class={cn('group/copy size-6 shrink-0', className)}
		>
			<span class="grid size-3.5 place-items-center">
				<span
					class="col-start-1 row-start-1 flex [&_svg]:transition-[stroke-width] [&_svg]:duration-80 group-hover/copy:[&_svg]:stroke-[2]"
					style={motionStyle(copyIconMotion)}
					{@attach motion(copyIconMotion)}
				>
					<CopyIcon size={14} strokeWidth={1.5} />
				</span>
				<span
					class={cn('col-start-1 row-start-1 flex', failed && 'text-destructive')}
					style={motionStyle(checkIconMotion)}
					{@attach motion(checkIconMotion)}
				>
					<svg
						width={14}
						height={14}
						viewBox="2 4 20 16"
						fill="none"
						stroke="currentColor"
						stroke-width={2}
						stroke-linecap="round"
						stroke-linejoin="round"
						aria-hidden="true"
					>
						<!-- The check (or the x of a failed copy) draws itself. -->
						{#key `${result}-${count}`}
							<path
								d={failed ? 'M9 9L15 15M15 9L9 15' : 'M6 12L10 16L18 8'}
								{@attach motion(() => ({
									initial: { pathLength: 0 },
									animate: {
										pathLength: 1,
										transition: { duration: 0.08, ease: 'easeOut' },
									},
								}))}
							/>
						{/key}
					</svg>
				</span>
			</span>
		</Button>
	{/snippet}
</Tooltip>
<!-- Beside the button, not inside it: a button's content is its name,
     and a live region nested there can go unannounced. -->
<span class="sr-only" role="status" aria-live="polite">
	{idle ? '' : outcome}
</span>
