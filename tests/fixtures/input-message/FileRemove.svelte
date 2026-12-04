<!-- tests/ui-polish.test.tsx (InputMessage file remove, Composer): one PDF attached. -->
<script lang="ts">
	import { InputMessage } from '#lib/components/ui/input-message/index.js';

	let value = $state('');
	let files = $state([new File(['x'], 'notes.pdf', { type: 'application/pdf' })]);
</script>

<InputMessage bind:value {files} onFilesChange={(next) => (files = next)} onSend={() => {}} />
