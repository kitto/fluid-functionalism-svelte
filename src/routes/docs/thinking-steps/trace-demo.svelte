<!-- Ported from mickadesign/fluid-functionalism app/docs/thinking-steps/page.tsx @ d26eb157 (TraceDemo) -->
<script lang="ts">
	import {
		ThinkingSteps,
		ThinkingStepsHeader,
		ThinkingStepsContent,
		ThinkingStep,
	} from '#lib/components/ui/thinking-steps/index.js';

	/** Reasoning, a tool trace and a plan, side by side. The button replays the
	 *  reasoning run: open while it thinks, closed when it is done. */
	let streaming = $state(false);
	let timer: ReturnType<typeof setTimeout> | null = null;
	$effect(() => () => {
		if (timer) clearTimeout(timer);
	});
	const run = () => {
		if (timer) clearTimeout(timer);
		streaming = true;
		timer = setTimeout(() => (streaming = false), 2400);
	};
</script>

<div class="flex w-full max-w-[360px] flex-col gap-4">
	<div class="flex flex-col items-start gap-1">
		<ThinkingSteps running={streaming}>
			<ThinkingStepsHeader meta={streaming ? undefined : '12s'}>
				{streaming ? 'Thinking' : 'Thought'}
			</ThinkingStepsHeader>
			<ThinkingStepsContent>
				{'The build is slow because image optimization runs on every deploy: its cache key includes the commit hash, so nothing is ever reused.'}
			</ThinkingStepsContent>
		</ThinkingSteps>
		<button
			type="button"
			onclick={run}
			disabled={streaming}
			class="ml-3 cursor-pointer text-site-caption text-muted-foreground underline underline-offset-2 outline-none hover:text-foreground disabled:cursor-default disabled:opacity-50 focus-visible:ring-1 focus-visible:ring-[color:var(--focus-ring,#6B97FF)]"
		>
			Think again
		</button>
	</div>
	<ThinkingSteps>
		<ThinkingStepsHeader meta="3 steps">Worked</ThinkingStepsHeader>
		<ThinkingStepsContent>
			<ThinkingStep icon="search" label="Searched the docs" meta="0.4s" />
			<ThinkingStep
				icon="globe"
				label="Read the Image component docs"
				href="https://nextjs.org/docs/app/api-reference/components/image"
			/>
			<ThinkingStep icon="circle-alert" label="Failed to run pnpm lint" status="error" isLast />
		</ThinkingStepsContent>
	</ThinkingSteps>
	<ThinkingSteps>
		<ThinkingStepsHeader meta="1 of 3 done">Plan</ThinkingStepsHeader>
		<ThinkingStepsContent>
			<ThinkingStep icon="check" label="Replace the imports" />
			<ThinkingStep icon="loader" label="Renaming the props" status="active" />
			<ThinkingStep icon="circle" label="Run the type checker" status="upcoming" isLast />
		</ThinkingStepsContent>
	</ThinkingSteps>
</div>
