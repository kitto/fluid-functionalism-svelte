<!-- Ours: a composer whose status, queue and value the test drives, recording every send. -->
<script lang="ts">
	import {
		InputMessage,
		type InputMessageProps,
		type QueuedMessage,
	} from '#lib/components/ui/input-message/index.js';

	type Status = InputMessageProps['status'];
	let {
		controls,
		initialQueue = [],
		initialStatus,
		...props
	}: Partial<InputMessageProps> & {
		controls: { setStatus?: (s: Status) => void; sent: [string, string | undefined][] };
		initialQueue?: QueuedMessage[];
		initialStatus?: Status;
	} = $props();
	let value = $state('');
	// svelte-ignore state_referenced_locally
	let queue = $state<QueuedMessage[]>(initialQueue);
	// svelte-ignore state_referenced_locally
	let status = $state<Status>(initialStatus);
	// svelte-ignore state_referenced_locally
	controls.setStatus = (s) => (status = s);
</script>

<InputMessage
	bind:value
	{status}
	{queue}
	onQueueChange={(next) => (queue = next)}
	onSend={(text, _files, meta) => {
		controls.sent.push([text, meta?.queuedId]);
		value = '';
	}}
	{...props}
/>
<output data-testid="queue">{queue.map((q) => q.text).join('|')}</output>
