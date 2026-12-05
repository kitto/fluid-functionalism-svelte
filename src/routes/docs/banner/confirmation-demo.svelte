<!-- Ported from mickadesign/fluid-functionalism app/docs/banner/confirmation-demo.tsx @ 033f95e7 -->
<script lang="ts">
	import { Confirmation, type ConfirmationState } from '#lib/components/ui/confirmation/index.js';
	import { Button } from '#lib/components/ui/button/index.js';

	let state = $state<ConfirmationState>('requested');
</script>

<div class="flex w-full max-w-[480px] flex-col items-start gap-3">
	<Confirmation
		title="Run pnpm build?"
		description="Builds the app into .next. Takes about a minute."
		{state}
		onApprove={() => (state = 'approved')}
		onDeny={() => (state = 'denied')}
	/>
	<!-- Reserved from the start, so the answer never moves the page. -->
	<Button
		variant="ghost"
		size="compact"
		onclick={() => (state = 'requested')}
		class={state === 'requested' ? 'invisible' : undefined}
	>
		Ask again
	</Button>
</div>
