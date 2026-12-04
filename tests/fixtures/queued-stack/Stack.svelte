<!-- Fixture for tests/queued-stack.test.ts: a QueuedStack that owns its queue, as the docs demo
     does, and logs what it is asked to do. -->
<script lang="ts">
	import { QueuedStack } from '#lib/components/queued-stack/index.js';
	import type { QueuedMessage } from '#lib/components/ui/input-message/index.js';

	let {
		initialQueue,
		log = [],
		controls = {},
	}: {
		initialQueue: QueuedMessage[];
		log?: string[];
		controls?: { add?: (item: QueuedMessage) => void };
	} = $props();

	// svelte-ignore state_referenced_locally
	let queue = $state(initialQueue);
	// svelte-ignore state_referenced_locally
	controls.add = (item) => (queue = [...queue, item]);
</script>

<div style="position: relative; width: 600px; height: 400px">
	<QueuedStack
		{queue}
		onQueueChange={(next) => {
			queue = next;
			log.push(`reorder ${next.map((x) => x.id).join(',')}`);
		}}
		onEdit={(item) => {
			log.push(`edit ${item.id}`);
			queue = queue.filter((x) => x.id !== item.id);
		}}
		onRemove={(item) => {
			log.push(`remove ${item.id}`);
			queue = queue.filter((x) => x.id !== item.id);
		}}
		bottom={60}
	/>
	<output data-testid="order">{queue.map((x) => x.id).join(',')}</output>
</div>

<style>
	/* The browser tests load no Tailwind: the utilities the stack's geometry rests on. */
	:global(.absolute) {
		position: absolute;
	}
	:global(.inset-x-0) {
		left: 0;
		right: 0;
	}
	:global(.inset-0) {
		inset: 0;
	}
	:global(.bottom-0) {
		bottom: 0;
	}
	:global(.left-0) {
		left: 0;
	}
	:global(.left-10) {
		left: 40px;
	}
	:global(.right-10) {
		right: 40px;
	}
	:global(.flex) {
		display: flex;
	}
</style>
