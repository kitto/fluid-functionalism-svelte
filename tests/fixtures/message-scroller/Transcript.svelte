<!-- Fixture for tests/message-scroller.test.ts: upstream's `Transcript`, with the `autoScroll`
     case's props, and rows to add for the anchor cases. -->
<script lang="ts">
	import {
		MessageScroller,
		MessageScrollerButton,
		MessageScrollerContent,
		MessageScrollerItem,
	} from '#lib/components/ui/message-scroller/index.js';

	let {
		autoScroll,
		button = true,
		rows = [],
	}: {
		autoScroll?: boolean;
		button?: boolean;
		rows?: { id: string; anchor?: boolean }[];
	} = $props();
</script>

<MessageScroller {autoScroll}>
	<MessageScrollerContent>
		<MessageScrollerItem>Hello</MessageScrollerItem>
		{#each rows as row (row.id)}
			<MessageScrollerItem anchor={row.anchor} data-row={row.id}>{row.id}</MessageScrollerItem>
		{/each}
	</MessageScrollerContent>
	{#if button}<MessageScrollerButton />{/if}
</MessageScroller>
