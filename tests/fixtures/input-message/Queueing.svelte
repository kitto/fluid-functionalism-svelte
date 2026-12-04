<!-- tests/input-message-files.test.tsx (Queueing): a streaming composer that owns its queue. -->
<script lang="ts">
	import { InputMessage, type QueuedMessage } from '#lib/components/ui/input-message/index.js';

	let { onQueue }: { onQueue: (next: QueuedMessage[]) => void } = $props();
	let value = $state('');
	let queue = $state<QueuedMessage[]>([]);
</script>

<InputMessage
	bind:value
	status="streaming"
	{queue}
	onQueueChange={(next) => {
		onQueue(next);
		queue = next;
	}}
/>
