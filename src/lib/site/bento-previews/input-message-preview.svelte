<!-- Ported from mickadesign/fluid-functionalism app/components/bento-previews.tsx @ d26eb157 (InputMessagePreview) -->
<script lang="ts">
	import { InputMessage } from '#lib/components/ui/input-message/index.js';

	let value = $state('');
</script>

<div class="w-full max-w-[440px]">
	<InputMessage
		bind:value
		onSend={() => (value = '')}
		placeholderSuggestion="Why is every other input box so stiff?"
	/>
</div>
