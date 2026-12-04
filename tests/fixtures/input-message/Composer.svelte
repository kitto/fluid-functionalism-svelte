<!-- tests/input-message-files.test.tsx (Composer): a composer that owns its value and files. -->
<script lang="ts">
	import { InputMessage, type InputMessageProps } from '#lib/components/ui/input-message/index.js';

	let { onFilesChange, ...props }: Partial<InputMessageProps> = $props();
	let value = $state('');
	let files = $state<File[]>([]);
</script>

<InputMessage
	bind:value
	{files}
	onFilesChange={(next) => {
		files = next;
		onFilesChange?.(next);
	}}
	{...props}
/>
