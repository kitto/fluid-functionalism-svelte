<!-- Ported from mickadesign/fluid-functionalism app/components/bento-previews.tsx @ 6c7bfa59 (ChatMessagePreview) -->
<script lang="ts">
	import { ChatMessage } from '#lib/components/ui/chat-message/index.js';
</script>

<div class="flex w-full max-w-[300px] flex-col gap-1">
	<!-- Already sent: initial={false} skips their entrance. -->
	<ChatMessage from="user" size="compact" initial={false}>
		Why is every other input box so stiff?
	</ChatMessage>
	<ChatMessage from="assistant" size="compact" initial={false}>
		Because nothing about them moves with you.
	</ChatMessage>
</div>
