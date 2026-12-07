<!-- Ported from mickadesign/fluid-functionalism registry/base/thinking-steps.tsx @ 033f95e7 (ThinkingStep) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { spring } from '#lib/springs.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { useSize } from '#lib/size-context/index.js';
	import { motion, motionStyle, type MotionProps } from '#lib/motion/index.js';
	import type { ThinkingStepProps } from './thinking-steps.js';

	let {
		icon = 'dot',
		showIcon = true,
		label,
		description,
		meta,
		href,
		status = 'complete',
		delay = 0.08,
		isLast = false,
		children,
		class: className,
	}: ThinkingStepProps = $props();

	const icons = useIcons();
	const Icon = $derived(icons[icon]);
	const shape = useShape();
	const sizeClasses = useSize();

	/** Measured layout height for a step's opening animation. `height: "auto"`
	 *  is resolved by framer from the element's *visual* (transformed) size, so
	 *  under a scaled ancestor (the /demo card) every step springs out to scale x
	 *  its real height and snaps back when "auto" lands — the whole list visibly
	 *  overshoots as it builds. offsetHeight and ResizeObserver are
	 *  transform-immune. Same setup as CollapsePanel above. */
	let stepHeight = $state<number | null>(null);
	function stepRef(el: HTMLDivElement) {
		const sync = () => {
			if (el.offsetHeight > 0) stepHeight = el.offsetHeight;
		};
		sync();
		const ro = new ResizeObserver(sync);
		ro.observe(el);
		return () => ro.disconnect();
	}

	const isActive = $derived(status === 'active');
	// A link target often comes from a model or a tool. Only web addresses
	// and site paths become links; anything else (`javascript:`, `data:`)
	// renders as the plain label.
	const safeHref = $derived(href && /^(https?:\/\/|\/(?!\/))/i.test(href) ? href : undefined);
	const isError = $derived(status === 'error');
	// Planned, not started: shown, but quiet.
	const isUpcoming = $derived(status === 'upcoming');
	const labelClass = $derived(
		cn(
			sizeClasses.type.body,
			isError ? 'text-destructive' : isUpcoming ? 'text-muted-foreground' : 'text-foreground',
			isActive && 'shimmer-text',
		),
	);
	const labelWeight = $derived(isUpcoming ? fontWeights.normal : fontWeights.semibold);
	const heightMotion = (): MotionProps => ({
		initial: { height: 0 },
		animate: { height: stepHeight ?? 0 },
		transition: spring.slow,
	});
	const fadeMotion = (): MotionProps => ({
		initial: { opacity: 0 },
		animate: { opacity: 1 },
		transition: { duration: 0.24, delay, ease: 'easeOut' },
	});
</script>

{#if status !== 'pending'}
	<!-- Outer: animates height to create space smoothly -->
	<div
		class={cn('relative z-10 overflow-hidden', className)}
		style={motionStyle(heightMotion)}
		{@attach motion(heightMotion)}
	>
		<!-- Inner: fades content in after space starts opening — and is the
		     element measured for the height above. -->
		<div {@attach stepRef} style={motionStyle(fadeMotion)} {@attach motion(fadeMotion)}>
			<!-- Content row — this is the fluid hover target -->
			<div class={cn('flex gap-2.5 px-2 py-1.5', shape.item)}>
				<!-- Icon column with continuous connector line -->
				<div class="flex flex-col items-center shrink-0 w-[14px]">
					<div class="pt-0.5">
						{#if showIcon}
							<Icon
								size={sizeClasses.variant === 'compact' ? 12 : 14}
								strokeWidth={1.5}
								class={cn(
									isError
										? 'text-destructive'
										: isUpcoming
											? 'text-muted-foreground opacity-60'
											: 'text-muted-foreground',
								)}
							/>
						{:else}
							<div class="w-[14px] h-[14px] flex items-center justify-center">
								<div class="w-1.5 h-1.5 rounded-full bg-muted-foreground/60"></div>
							</div>
						{/if}
					</div>
					<!-- Line stretches from icon to bottom of this step -->
					{#if !isLast}
						<div class="flex-1 w-px bg-border/60 mt-1"></div>
					{/if}
				</div>

				<!-- Text content -->
				<div class="flex-1 flex flex-col gap-1 min-w-0">
					<span class="flex items-baseline gap-2">
						{#if safeHref}
							<a
								href={safeHref}
								target="_blank"
								rel="noreferrer"
								class={cn(
									labelClass,
									'min-w-0 rounded-sm underline-offset-2 outline-none hover:underline',
									'focus-visible:ring-1 focus-visible:ring-[color:var(--focus-ring,#6B97FF)]',
								)}
								style:font-variation-settings={labelWeight}
							>
								{label}{#if isActive}…{/if}<span class="sr-only">{' (opens in a new tab)'}</span>
							</a>
						{:else}
							<span class={cn(labelClass, 'min-w-0')} style:font-variation-settings={labelWeight}>
								{label}{#if isActive}…{/if}
							</span>
						{/if}
						{#if meta != null}
							<span
								class={cn(sizeClasses.type.body, 'shrink-0 tabular-nums text-muted-foreground')}
							>
								{#if typeof meta === 'function'}{@render meta()}{:else}{meta}{/if}
							</span>
						{/if}
					</span>
					{#if description}
						<span class={cn(sizeClasses.type.body, 'text-muted-foreground')}>
							{description}
						</span>
					{/if}
					{@render children?.()}
				</div>
			</div>
		</div>
	</div>
{/if}
