// Ported from mickadesign/fluid-functionalism app/docs/input-message/page.tsx @ d26eb157 (the code samples)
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

export const queuedCode = `<script lang="ts">
  import { motion, presence, presenceGroup, animationControls, layoutId, layoutCorrect } from '$lib/motion';
  import { spring } from '$lib/springs';
  import { fontWeights } from '$lib/font-weight';
  import { useIcons } from '$lib/icon-context';
  import { InputMessage, type QueuedMessage } from '$lib/components/ui/input-message';
  import { ChatMessage } from '$lib/components/ui/chat-message';
  import { ThinkingIndicator } from '$lib/components/ui/thinking-indicator';
  import { FileThumbnail } from '$lib/components/ui/file-thumbnail';

  // Sent turns dispatched from the queue keep their queued id, so the front
  // stack card and the sent bubble can share a layoutId and morph.
  type Turn = { from: 'user' | 'assistant'; text: string; thinking?: boolean; id?: string };

  // ── Stack geometry. Collapsed: the front card plus up to 2 peeks behind it
  // (12px offsets); expanded: every card in its own slot with 8px gaps.
  const CARD_H = 44; // 38 at the compact size step (useQueueCardHeight)
  const PEEK = 12;
  const GAP = 8;
  const MAX_PEEK = 2;

  const icons = useIcons();
  const PencilIcon = $derived(icons.pencil);
  const XIcon = $derived(icons.x);
  const CornerDownRightIcon = $derived(icons['corner-down-right']);

  let value = $state('');
  let queue = $state<QueuedMessage[]>([]);
  let status = $state<'idle' | 'streaming'>('idle');
  let chat = $state<Turn[]>([]);
  // The message currently playing its queued→sent morph. Morph props apply ONLY
  // to this one, ONLY briefly — otherwise every transcript reflow would re-fire
  // the layout animation on the settled bubble.
  let morphingId = $state<string | null>(null);
  const timers: ReturnType<typeof setTimeout>[] = [];

  // Stand-in for a real assistant: append the user turn plus an assistant
  // placeholder in its "thinking" state, hold there for a beat, then stream the
  // reply in word-by-word. The final streaming→idle edge releases the next
  // queued message.
  const respond = (text: string, queuedId?: string) => {
    const reply = \`Replying to "\${text}". A fuller answer that streams in…\`;
    chat.push({ from: 'user', text, id: queuedId }, { from: 'assistant', text: '', thinking: true });
    status = 'streaming';

    // A dispatched (from-queue) message morphs from its stack card: flag it,
    // then drop the morph props once the transition has settled.
    if (queuedId) {
      morphingId = queuedId;
      timers.push(setTimeout(() => (morphingId = null), 450));
    }

    const words = reply.split(' ');
    timers.push(setTimeout(() => {
      words.forEach((_, i) => {
        timers.push(setTimeout(() => {
          chat[chat.length - 1] = { from: 'assistant', text: words.slice(0, i + 1).join(' ') };
          if (i === words.length - 1) status = 'idle';
        }, i * 150));
      });
    }, 4000)); // think before streaming
  };

  $effect(() => () => timers.forEach(clearTimeout));

  // Float the composer over the transcript: measure it to reserve scroll
  // padding and to position the queue stack, and keep the transcript pinned.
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
    void chat.length;
    void inputH;
    void queue.length;
    if (scrollEl) scrollEl.scrollTop = scrollEl.scrollHeight;
  });

  // Derived stack heights: the collapsed pile and the fanned-out column.
  const collapsedStackH = $derived(CARD_H + Math.min(Math.max(queue.length - 1, 0), MAX_PEEK) * PEEK);
  const expandedStackH = $derived(queue.length * CARD_H + Math.max(queue.length - 1, 0) * GAP);
  // Collapsed, anything past the front card + peeks is hidden — surface that
  // overflow as a count on the gutter arrow.
  const hiddenCount = $derived(Math.max(0, queue.length - (MAX_PEEK + 1)));

  // Hover fans the stack out (tap-to-expand on touch, where the edit/remove
  // group is also always shown); dragging a card reorders it. The pointer
  // wiring — window pointermove/up listeners that pick the hovered slot into
  // \`queue\` and track \`dragY\` — is elided; the motion targets below are the
  // load-bearing part.
  let hovered = $state(false);
  let draggingId = $state<string | null>(null);
  let dragY = $state(0);
  const expanded = $derived(hovered || draggingId !== null);

  // Enqueue recoil: once the collapsed pile hits its peek cap a new message
  // lands out of sight — recoil the whole stack on growth so it's still felt.
  const stackBump = animationControls();
  let prevCount = 0;
  $effect(() => {
    const count = queue.length;
    const prev = prevCount;
    prevCount = count;
    if (count > prev && prev > 0 && !expanded) {
      stackBump.set({ y: -7 });
      stackBump.start({ y: 0, transition: { type: 'spring', duration: 0.42, bounce: 0.5 } });
    }
  });

  // AnimatePresence initial={false}: cards already queued skip the entrance.
  const cards = presenceGroup();

  const editQueued = (item: QueuedMessage) => {
    value = item.text;
    queue = queue.filter((x) => x.id !== item.id);
  };
  const removeQueued = (item: QueuedMessage) => (queue = queue.filter((x) => x.id !== item.id));
</script>

<div class="relative w-full self-stretch">
  <div bind:this={scrollEl} class="absolute inset-0 overflow-y-auto scrollbar-hide">
    <!-- Reserve room under the transcript for the floating composer, plus the
         collapsed stack while anything is queued. -->
    <div
      class="flex min-h-full flex-col justify-start gap-2"
      style:padding-bottom="{inputH + 8 + (queue.length > 0 ? collapsedStackH + 8 : 0)}px"
    >
      {#each chat as m, i (i)}
        <!-- Queued→sent morph: the bubble shares the stack card's layoutId;
             the inner span is layout-corrected so the text doesn't stretch
             with the box scale. -->
        {@const morphing = !!m.id && m.id === morphingId}
        <ChatMessage
          from={m.from}
          initial={m.id ? false : undefined}
          {@attach layoutId(() => ({ id: morphing ? \`qm-\${m.id}\` : undefined, transition: spring.moderate }))}
        >
          {#if m.thinking}
            <ThinkingIndicator showIcon={false} class="px-0 py-0" />
          {:else if morphing}
            <span {@attach layoutCorrect} class="inline-block align-top">{m.text}</span>
          {:else}
            {m.text}
          {/if}
        </ChatMessage>
      {/each}
    </div>
  </div>

  <!-- Render the queue yourself as a Sonner-style stack overlaying just above
       the composer: a pile that fans out on hover. Front card (queue[0]) is
       next to dispatch. Double-click edits, × removes, drag reorders. -->
  {#if queue.length > 0}
    <div
      class="absolute inset-x-0 z-10"
      style:bottom="{inputH + 8}px"
      {@attach motion(() => ({
        initial: { opacity: 0 },
        animate: { opacity: 1, height: expanded ? expandedStackH : collapsedStackH },
        transition: { ...spring.moderate, bounce: 0 },
      }))}
      out:presence={{ exit: { opacity: 0 }, transition: { ...spring.moderate, bounce: 0 } }}
      onmouseenter={() => (hovered = true)}
      onmouseleave={() => (hovered = false)}
    >
      <!-- Recoils as a whole on enqueue (see stackBump above). -->
      <div {@attach stackBump.attach} {@attach cards.attach} class="absolute inset-0">
        <!-- 40px gutter column: a ↳ arrow, with the total count fading in
             beside it once cards overflow the visible peeks. -->
        <div
          class="absolute bottom-0 left-0 flex items-center justify-end gap-1 pr-1 text-muted-foreground"
          style:height="{CARD_H}px"
          style:width="40px"
        >
          {#if hiddenCount > 0}
            <span
              {@attach motion(() => ({
                initial: { opacity: 0, scale: 0.6 },
                animate: { opacity: 1, scale: 1 },
                transition: spring.fast,
              }))}
              out:presence={{ exit: { opacity: 0, scale: 0.6 }, transition: spring.fast }}
              class="pointer-events-none text-[10px] leading-none tabular-nums text-muted-foreground"
              style:font-variation-settings={fontWeights.semibold}
            >{queue.length}</span>
          {/if}
          <CornerDownRightIcon size={16} strokeWidth={2} />
        </div>
        {#each queue as item, i (item.id)}
          {@const peek = Math.min(i, MAX_PEEK)}
          {@const isDragging = draggingId === item.id}
          {@const target = expanded
            ? { y: isDragging ? dragY : -i * (CARD_H + GAP), scale: isDragging ? 1.03 : 1, opacity: 1 }
            : { y: -peek * PEEK, scale: 1 - peek * 0.05, opacity: i <= MAX_PEEK ? 1 : 0 }}
          <!-- Morph target, shared with the sent bubble — text-only cards
               only (attachment layouts differ too much), and dropped
               while any drag is in progress (the layout morph
               fights the animated y otherwise).
               left-10/right-10 = equal 40px gutters (the left one holds
               the arrow column). rounded-[20px] is the shape.bg token;
               pl-2 squares the padding around attachment thumbnails.
               Compact step: gap-1.5, pl-3 (pl-1.5 with files), pr-1. -->
          <div
            {@attach layoutId(() => ({
              id: draggingId === null && item.files.length === 0 ? \`qm-\${item.id}\` : undefined,
            }))}
            ondblclick={() => editQueued(item)}
            {@attach motion(() => ({
              initial: cards.initial({ opacity: 0, y: 14, scale: 0.96 }),
              animate: target,
              transition: isDragging ? { duration: 0 } : spring.moderate,
            }))}
            out:presence={{ exit: { opacity: 0, scale: 0.9, transition: { duration: 0.12 } } }}
            style:height="{CARD_H}px"
            style:transform-origin="bottom center"
            style:z-index={isDragging ? 200 : 100 - i}
            style:cursor={expanded ? 'grab' : 'default'}
            class="group/qm absolute bottom-0 left-10 right-10 flex select-none items-center gap-2 {item.files.length > 0
              ? 'pl-2'
              : 'pl-3.5'} pr-1.5 rounded-[20px] bg-[color-mix(in_oklab,var(--accent),var(--background)_68%)] text-subtitle text-muted-foreground shadow-surface-3 active:cursor-grabbing"
          >
            <!-- Attachments: small thumbnails (28px; 24 at the compact
                 step), then a +N chip past 3. -->
            {#if item.files.length > 0}
              <div class="pointer-events-none flex shrink-0 items-center gap-1">
                {#each item.files.slice(0, 3) as f, fi (fi)}
                  <FileThumbnail file={f} size={28} radius={12} />
                {/each}
                {#if item.files.length > 3}
                  <span class="flex h-7 w-7 items-center justify-center rounded-xl bg-background/40 text-[11px] leading-3.5 tabular-nums text-foreground">
                    +{item.files.length - 3}
                  </span>
                {/if}
              </div>
            {/if}
            <span class="pointer-events-none min-w-0 flex-1 truncate">{item.text}</span>
            <!-- Edit + remove, revealed on hover (always shown on touch,
                 where there is no hover). -->
            <div class="hidden shrink-0 items-center gap-1 group-hover/qm:flex">
              <button
                type="button"
                onclick={() => editQueued(item)}
                aria-label={\`Edit queued message: \${item.text}\`}
                class="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted-foreground outline-none hover:bg-hover hover:text-foreground focus-visible:ring-1 focus-visible:ring-[color:var(--focus-ring,#6B97FF)]"
              >
                <PencilIcon size={14} strokeWidth={2} />
              </button>
              <button
                type="button"
                onclick={() => removeQueued(item)}
                aria-label={\`Remove queued message: \${item.text}\`}
                class="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted-foreground outline-none hover:bg-hover hover:text-foreground focus-visible:ring-1 focus-visible:ring-[color:var(--focus-ring,#6B97FF)]"
              >
                <XIcon size={14} strokeWidth={2.5} />
              </button>
            </div>
          </div>
        {/each}
      </div>
    </div>
  {/if}

  <!-- showQueue={false}: render the queue yourself (the stack above) instead.
       history: sent user turns, oldest first — ArrowUp/ArrowDown recall them.
       While idle this sends; the component also calls onSend itself to
       auto-dispatch the head of the queue on each streaming→idle edge —
       meta.queuedId tags those so the morph can find its stack card, and a
       dispatch must leave any in-progress draft untouched.
       Stop ends the current response; returning to idle immediately releases
       the next queued message. -->
  <InputMessage
    bind:ref={inputEl}
    class="absolute inset-x-0 bottom-0"
    bind:value
    {status}
    {queue}
    onQueueChange={(next) => (queue = next)}
    showQueue={false}
    history={chat.filter((m) => m.from === 'user').map((m) => m.text)}
    onSend={(text, files, meta) => {
      if (text) respond(text, meta?.queuedId);
      if (!meta?.queuedId) value = '';
    }}
    onStop={() => {
      timers.forEach(clearTimeout);
      status = 'idle';
    }}
    placeholder="Send while I'm responding to queue a message…"
  />
</div>

<!-- Queue interactions: double-click (or Enter/F2) a row to edit it back into
     the composer, × (or Delete) to remove, drag or Alt+↑/↓ to reorder. -->`;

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
