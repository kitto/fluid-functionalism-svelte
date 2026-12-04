// Ported from mickadesign/fluid-functionalism app/docs/input-message/page.tsx @ 6c7bfa59 (the code samples)
// Svelte: the samples are Svelte 5, and live outside the page because Vite's dependency scan
// reads import lines out of a .svelte file's script as text, strings included, and $lib in a
// sample fails it.

export const basicCode = `<script lang="ts">
  import { InputMessage } from '$lib/components/ui/input-message';

  let value = $state('');
</script>

<div class="w-full max-w-xl">
  <InputMessage bind:value onSend={(text) => console.log('send:', text)} />
</div>`;

export const suggestionsCode = `<script lang="ts">
  import { InputMessage } from '$lib/components/ui/input-message';

  const SUGGESTIONS = [
    'What is Fluid Functionalism about?',
    'How does Micka tune the springs behind these animations?',
    'Install the InputMessage component in my project',
    'Draft a short thank-you note to Micka for the library',
  ];

  let value = $state('');
</script>

<!-- The ghost placeholder renders with a Tab keycap — Tab fills it into the
     composer. ArrowDown/ArrowUp walk the list below (focus stays in the
     textarea) and Enter or click fills the highlighted prompt; the first row
     shows a ↓ hint until a row is highlighted. Typing collapses the list. -->
<div class="w-full max-w-xl">
  <InputMessage
    bind:value
    onSend={() => (value = '')}
    placeholderSuggestion="Why is every other input box so stiff?"
    suggestions={SUGGESTIONS}
  />
</div>`;

export const attachmentsCode = `<script lang="ts">
  import { InputMessage } from '$lib/components/ui/input-message';
  import { ChatMessage } from '$lib/components/ui/chat-message';

  type Msg = { from: 'user' | 'assistant'; text: string; files?: File[] };

  let value = $state('');
  let files = $state<File[]>([]);
  let messages = $state<Msg[]>([]);

  // Pre-fill the composer with a real image + PDF. Images use object-cover;
  // PDFs render their first page via pdfjs. Both show the × remove button.
  $effect(() => {
    Promise.all([
      fetch('/photo.png')
        .then((r) => r.blob())
        .then((b) => new File([b], 'photo.png', { type: 'image/png' })),
      fetch('/Receipt-2581-4039-8265.pdf')
        .then((r) => r.blob())
        .then((b) => new File([b], 'Receipt-2581-4039-8265.pdf', { type: 'application/pdf' })),
    ]).then((loaded) => (files = loaded));
  });

  // Float the composer over the history: measure its height to reserve scroll
  // padding, and keep the transcript pinned to the bottom as it grows.
  let inputEl = $state<HTMLDivElement | null>(null);
  let inputH = $state(0);
  $effect(() => {
    const el = inputEl;
    if (!el) return;
    const ro = new ResizeObserver(() => (inputH = el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  });

  let scrollEl = $state<HTMLDivElement | null>(null);
  $effect(() => {
    void messages.length;
    void inputH;
    if (scrollEl) scrollEl.scrollTop = scrollEl.scrollHeight;
  });
</script>

<div class="relative w-full h-[440px]">
  <div bind:this={scrollEl} class="absolute inset-0 overflow-y-auto scrollbar-hide">
    <div class="flex min-h-full flex-col justify-start gap-2" style:padding-bottom="{inputH + 12}px">
      {#each messages as m, i (i)}
        <ChatMessage from={m.from} files={m.files}>{m.text}</ChatMessage>
      {/each}
    </div>
  </div>
  <InputMessage
    bind:ref={inputEl}
    class="absolute inset-x-0 bottom-0"
    bind:value
    {files}
    onFilesChange={(next) => (files = next)}
    onSend={(text, attachments) => {
      // Send pushes the message along with its attachments into the transcript.
      if (!text && attachments.length === 0) return;
      messages.push({ from: 'user', text, files: attachments });
      value = '';
      files = [];
    }}
  />
</div>`;

export const leftOnlyCode = `<script lang="ts">
  import { InputMessage } from '$lib/components/ui/input-message';
  import { Button } from '$lib/components/ui/button';
  import { useIcon } from '$lib/icon-context';

  let value = $state('');
  const plusIcon = useIcon('plus');
  const PlusIcon = $derived(plusIcon());
</script>

<div class="w-full max-w-xl">
  <InputMessage bind:value>
    {#snippet leftSlot()}
      <Button variant="ghost" size="icon-sm" aria-label="Attach">
        <PlusIcon />
      </Button>
    {/snippet}
  </InputMessage>
</div>`;

export const rightOnlyCode = `<script lang="ts">
  import { InputMessage } from '$lib/components/ui/input-message';
  import { Button } from '$lib/components/ui/button';
  import { useIcon } from '$lib/icon-context';

  let value = $state('');
  const chevronDownIcon = useIcon('chevron-down');
</script>

<div class="w-full max-w-xl">
  <InputMessage bind:value>
    {#snippet rightSlot()}
      <Button variant="ghost" size="sm" trailingIcon={chevronDownIcon()}>Sonnet 4.6</Button>
    {/snippet}
  </InputMessage>
</div>`;

export const sendHandlerCode = `<script lang="ts">
  import { InputMessage } from '$lib/components/ui/input-message';
  import { ChatMessage } from '$lib/components/ui/chat-message';

  let value = $state('');
  let messages = $state<string[]>([]);
</script>

<div class="w-full max-w-xl flex flex-col gap-3">
  {#if messages.length > 0}
    <div class="flex flex-col gap-2">
      {#each messages as m, i (i)}
        <ChatMessage from="user">{m}</ChatMessage>
      {/each}
    </div>
  {/if}
  <InputMessage
    bind:value
    onSend={(text) => {
      if (text) messages.push(text);
      value = '';
    }}
    placeholder="Press Enter to send. Shift+Enter for newline."
  />
</div>`;

export const disabledCode = `<script lang="ts">
  import { InputMessage } from '$lib/components/ui/input-message';
</script>

<div class="w-full max-w-xl">
  <InputMessage value="This composer is disabled" disabled />
</div>`;

export const transcriptCode = `<script lang="ts">
  import {
    MessageScroller, MessageScrollerContent,
    MessageScrollerItem, MessageScrollerButton,
  } from '$lib/components/ui/message-scroller';
  import { ChatMessage } from '$lib/components/ui/chat-message';
</script>

<!-- Give the scroller a height: it fills it. -->
<MessageScroller class="h-96" viewportClassName="p-4">
  <MessageScrollerContent class="gap-2">
    {#each messages as m (m.id)}
      <!-- anchor: a user turn glides to the top, the reply grows under it. -->
      <MessageScrollerItem anchor={m.from === 'user'}>
        <ChatMessage from={m.from}>{m.text}</ChatMessage>
      </MessageScrollerItem>
    {/each}
  </MessageScrollerContent>
  <MessageScrollerButton />
</MessageScroller>`;

export const aiSdkCode = `<script lang="ts">
  import { Chat } from '@ai-sdk/svelte';
  import {
    getToolName,
    isToolUIPart,
    lastAssistantMessageIsCompleteWithApprovalResponses,
  } from 'ai';
  import {
    MessageScroller, MessageScrollerContent,
    MessageScrollerItem, MessageScrollerButton,
  } from '$lib/components/ui/message-scroller';
  import { ChatMessage } from '$lib/components/ui/chat-message';
  import { InputMessage } from '$lib/components/ui/input-message';
  import { ThinkingIndicator } from '$lib/components/ui/thinking-indicator';
  import {
    ThinkingSteps, ThinkingStepsHeader, ThinkingStepsContent,
  } from '$lib/components/ui/thinking-steps';
  import { Confirmation } from '$lib/components/ui/confirmation';

  // sendMessage takes a FileList, the composer hands back File[].
  function toFileList(files: File[]) {
    const transfer = new DataTransfer();
    files.forEach((file) => transfer.items.add(file));
    return transfer.files;
  }

  let draft = $state('');
  let files = $state<File[]>([]);
  const chat = new Chat({
    sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithApprovalResponses,
  });
</script>

<div class="flex h-dvh flex-col">
  <MessageScroller class="flex-1" viewportClassName="p-4">
    <!-- aria-busy: the reply is read once complete, not chunk by chunk. -->
    <MessageScrollerContent class="gap-2" aria-busy={chat.status === 'streaming'}>
      {#each chat.messages as message (message.id)}
        {@const from = message.role === 'user' ? 'user' : 'assistant'}
        <MessageScrollerItem anchor={from === 'user'}>
          {#each message.parts as part, i (i)}
            {#if part.type === 'text'}
              <ChatMessage {from}>{part.text}</ChatMessage>
            {:else if part.type === 'file'}
              <!-- A file part is already { url, mediaType }. -->
              <ChatMessage {from} files={[part]} />
            {:else if part.type === 'reasoning'}
              <ThinkingSteps running={part.state === 'streaming'}>
                <ThinkingStepsHeader>
                  {part.state === 'streaming' ? 'Thinking' : 'Thought'}
                </ThinkingStepsHeader>
                <ThinkingStepsContent>{part.text}</ThinkingStepsContent>
              </ThinkingSteps>
            {:else if isToolUIPart(part) && part.approval}
              <!-- Any tool part that asked: the banner stays once answered
                   and shows the answer, so the transcript keeps its row. -->
              {@const { id, approved } = part.approval}
              <Confirmation
                title={\`Run \${getToolName(part)}?\`}
                state={approved == null ? 'requested' : approved ? 'approved' : 'denied'}
                onApprove={() => chat.addToolApprovalResponse({ id, approved: true })}
                onDeny={() => chat.addToolApprovalResponse({ id, approved: false })}
              />
            {/if}
          {/each}
        </MessageScrollerItem>
      {/each}
      {#if chat.status === 'submitted'}<ThinkingIndicator />{/if}
    </MessageScrollerContent>
    <MessageScrollerButton />
  </MessageScroller>
  <InputMessage
    bind:value={draft}
    {files}
    onFilesChange={(next) => (files = next)}
    status={chat.status}
    onStop={() => chat.stop()}
    onSend={(text, sent) => {
      chat.sendMessage({ text, files: toFileList(sent) });
      draft = '';
      files = [];
    }}
  />
</div>`;
