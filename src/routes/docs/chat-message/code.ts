// Ported from mickadesign/fluid-functionalism app/docs/chat-message/page.tsx @ 033f95e7 (the code samples)
// Svelte: the samples live outside the page because Vite's dependency scan reads import
// lines out of a .svelte file's script as text, strings included, and $lib in a sample
// fails it.

export const conversationCode = `<script lang="ts">
  import { ChatMessage } from '$lib/components/ui/chat-message';
  import { Copy, RotateCcw } from '@lucide/svelte';
</script>

<!-- Timestamp + icon buttons are revealed on hover; their height is always
     reserved, so the gap between bubbles never shifts. The timestamp is a
     user-message affordance — assistant replies show their actions alone. -->
{#snippet actions()}
  <button aria-label="Copy"><Copy size={13} strokeWidth={1.5} /></button>
  <button aria-label="Regenerate"><RotateCcw size={13} strokeWidth={1.5} /></button>
{/snippet}

<!-- initial={false}: messages already there when the transcript first renders
     are already sent, so they skip the entrance. Messages added later animate in. -->
<div class="flex flex-col gap-2">
  <ChatMessage from="user" time="Wednesday 6:06 PM" {actions} initial={false}>
    What does "good design" actually mean? Everyone says it, no one defines it.
  </ChatMessage>
  <ChatMessage from="assistant" {actions} initial={false}>
    Good design is mostly invisible — you only notice it when it's missing. It's less about how something looks and more about how effortlessly it lets you do what you came to do.
  </ChatMessage>
  <ChatMessage from="user" time="Wednesday 6:07 PM" {actions} initial={false}>
    So function over form?
  </ChatMessage>
  <ChatMessage from="assistant" {actions} initial={false}>
    Not quite. Form is part of function — something that feels good to use is, in a real sense, working better. The split between the two is mostly a myth.
  </ChatMessage>
  <ChatMessage from="user" time="Wednesday 6:08 PM" {actions} initial={false}>
    That reframes it completely.
  </ChatMessage>
</div>`;

export const rolesCode = `<script lang="ts">
  import { ChatMessage } from '$lib/components/ui/chat-message';
</script>

<div class="flex flex-col gap-2">
  <ChatMessage from="user" initial={false}>Right-aligned accent bubble.</ChatMessage>
  <ChatMessage from="assistant" initial={false}>Left-aligned, no background.</ChatMessage>
</div>`;

export const attachmentsCode = `<script lang="ts">
  import { ChatMessage } from '$lib/components/ui/chat-message';
</script>

<!-- \`files\` is a standard File[] — e.g. straight from InputMessage's onSend. -->
<ChatMessage from="user" {files}>
  Can you use this as my new avatar?
</ChatMessage>`;
