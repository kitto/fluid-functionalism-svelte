<!-- Ported from mickadesign/fluid-functionalism app/docs/input-message/page.tsx @ 033f95e7 -->
<script lang="ts">
	// Svelte: the code samples are Svelte, and the With the AI SDK sample uses @ai-sdk/svelte's
	// Chat. The Attachments and Queued messages demos show our own picture and PDFs (art.ts),
	// not upstream's photo and PDFs. The Playground section waits for the playgrounds (not in
	// version 1).
	import { InputMessage } from '#lib/components/ui/input-message/index.js';
	import { ChatMessage } from '#lib/components/ui/chat-message/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { CodeBlock } from '#lib/components/ui/code-block/index.js';
	import { useIcon } from '#lib/icon-context/index.js';
	import { fontWeights } from '#lib/font-weight.js';
	import ComponentPreview from '#lib/docs/component-preview.svelte';
	import PropsTable from '#lib/docs/props-table.svelte';
	import DocPage from '#lib/docs/doc-page.svelte';
	import DocSection from '#lib/docs/doc-section.svelte';
	import {
		inputMessageProps,
		scrollerButtonProps,
		scrollerHookProps,
		scrollerItemProps,
		scrollerProps,
	} from '#lib/docs/api/input-message.js';
	import TranscriptDemo from './transcript-demo.svelte';
	import QueuedChatDemo from './queued-chat-demo.svelte';
	import { SAMPLE_IMAGE, receiptPdf } from './art.js';
	import { SUGGESTIONS } from './suggestions.js';
	import {
		aiSdkCode,
		attachmentsCode,
		basicCode,
		disabledCode,
		leftOnlyCode,
		queuedCode,
		rightOnlyCode,
		sendHandlerCode,
		suggestionsCode,
		transcriptCode,
	} from './code.js';

	let basicValue = $state('');
	let suggestValue = $state('');
	let leftValue = $state('');
	let rightValue = $state('');
	let handlerValue = $state('');
	let messages = $state<string[]>([]);
	// "Attachments" demo: a composer pre-filled with a real image + PDF, loaded
	// from public assets at mount. Sending pushes the message (with its
	// attachments) into a transcript and an assistant reply follows.
	// Svelte: the files are made here (art.ts) rather than fetched.
	let attachValue = $state('');
	let attachFiles = $state<File[]>([]);
	let attachMessages = $state<{ from: 'user' | 'assistant'; text: string; files?: File[] }[]>([]);
	// Keep the originally-loaded files so "Reset" can re-fill the composer.
	let initialAttachFiles: File[] = [];
	$effect(() => {
		const files = [
			new File([SAMPLE_IMAGE], 'avatar.svg', { type: 'image/svg+xml' }),
			new File([receiptPdf() as BlobPart], 'Receipt-2581-4039-8265.pdf', {
				type: 'application/pdf',
			}),
		];
		initialAttachFiles = files;
		attachFiles = files;
	});
	const resetAttachDemo = () => {
		attachMessages = [];
		attachValue = '';
		attachFiles = initialAttachFiles;
	};
	// Same floating-composer treatment as the main Example: measure the composer
	// to reserve scroll padding, and keep the transcript pinned to the bottom.
	let attachInputRef = $state<HTMLDivElement | null>(null);
	let attachInputH = $state(0);
	$effect(() => {
		const el = attachInputRef;
		if (!el) return;
		const ro = new ResizeObserver(() => (attachInputH = el.offsetHeight));
		ro.observe(el);
		attachInputH = el.offsetHeight;
		return () => ro.disconnect();
	});
	let attachScrollRef = $state<HTMLDivElement | null>(null);
	$effect(() => {
		void attachMessages.length;
		void attachInputH;
		const el = attachScrollRef;
		if (el) el.scrollTop = el.scrollHeight;
	});
	const plusIcon = useIcon('plus');
	const PlusIcon = $derived(plusIcon());
	const chevronDownIcon = useIcon('chevron-down');
	const resetIcon = useIcon('rotate-ccw');
	const ResetIcon = $derived(resetIcon());
</script>

<svelte:head>
	<title>InputMessage · Fluid Functionalism for Svelte</title>
</svelte:head>

{#snippet resetGlyph()}<ResetIcon size={16} strokeWidth={1.5} />{/snippet}

<DocPage
	title="InputMessage"
	slug="input-message"
	description="Chat-style message composer with an auto-resizing textarea, flexible left/right action slots, and a built-in send button on a Surface-2 substrate."
>
	<!-- PENDING: the Playground section; the playgrounds are not in version 1. -->

	<DocSection title="Basic">
		<ComponentPreview code={basicCode} minHeightClass="min-h-[280px]">
			<div class="w-full max-w-xl">
				<InputMessage bind:value={basicValue} onSend={() => (basicValue = '')} />
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Suggestions">
		<ComponentPreview code={suggestionsCode} minHeightClass="min-h-[360px]">
			<div class="w-full max-w-xl">
				<InputMessage
					bind:value={suggestValue}
					onSend={() => (suggestValue = '')}
					placeholderSuggestion="Why is every other input box so stiff?"
					suggestions={SUGGESTIONS}
				/>
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Attachments">
		<ComponentPreview
			code={attachmentsCode}
			minHeightClass="h-[440px]"
			align="bottom"
			padding="compact"
			playbackButton={attachMessages.length > 0
				? { icon: resetGlyph, tooltip: 'Reset', onClick: resetAttachDemo }
				: undefined}
		>
			<div class="relative w-full self-stretch">
				<div bind:this={attachScrollRef} class="absolute inset-0 overflow-y-auto scrollbar-hide">
					<div
						class="flex min-h-full flex-col justify-start gap-2"
						style:padding-bottom={`${attachInputH + 12}px`}
					>
						{#each attachMessages as m, i (i)}
							<ChatMessage from={m.from} files={m.files}>{m.text}</ChatMessage>
						{/each}
					</div>
				</div>
				<InputMessage
					bind:ref={attachInputRef}
					class="absolute inset-x-0 bottom-0"
					bind:value={attachValue}
					files={attachFiles}
					onFilesChange={(next) => (attachFiles = next)}
					onSend={(text, attachments) => {
						if (!text && attachments.length === 0) return;
						attachMessages = [...attachMessages, { from: 'user', text, files: attachments }];
						attachValue = '';
						attachFiles = [];
					}}
				/>
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Queued messages">
		<QueuedChatDemo code={queuedCode} />
	</DocSection>

	<DocSection title="Transcript">
		<p class="text-site-body text-muted-foreground mb-3">
			The composer ships with MessageScroller, the scroll position of the transcript above it. Send
			a message: it glides to the top and the reply grows under it. Scroll up while the reply
			streams and the view lets go; a button brings you back.
		</p>
		<ComponentPreview code={transcriptCode} padding="compact">
			<TranscriptDemo />
		</ComponentPreview>
	</DocSection>

	<DocSection title="With the AI SDK">
		<p class="text-site-body text-muted-foreground mb-3">
			Chat holds the messages and the status; the components render them. Map message.parts, pass
			status to the composer as is, and convert the composer&apos;s files to a FileList before
			sending.
		</p>
		<CodeBlock title="Chat.svelte" code={aiSdkCode} maxHeight={480} />
	</DocSection>

	<DocSection title="Left Slot Only">
		<ComponentPreview code={leftOnlyCode} minHeightClass="min-h-[280px]">
			<div class="w-full max-w-xl">
				<InputMessage bind:value={leftValue} onSend={() => (leftValue = '')}>
					{#snippet leftSlot()}
						<Button variant="ghost" size="icon-sm" aria-label="Attach">
							<PlusIcon />
						</Button>
					{/snippet}
				</InputMessage>
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Right Slot Only">
		<ComponentPreview code={rightOnlyCode} minHeightClass="min-h-[280px]">
			<div class="w-full max-w-xl">
				<InputMessage bind:value={rightValue} onSend={() => (rightValue = '')}>
					{#snippet rightSlot()}
						<Button variant="ghost" size="sm" trailingIcon={chevronDownIcon()}>Sonnet 4.6</Button>
					{/snippet}
				</InputMessage>
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Send Handler">
		<ComponentPreview
			code={sendHandlerCode}
			minHeightClass="min-h-[280px]"
			playbackButton={messages.length > 0
				? { icon: resetGlyph, tooltip: 'Clear messages', onClick: () => (messages = []) }
				: undefined}
		>
			<div class="w-full max-w-xl flex flex-col gap-3">
				{#if messages.length > 0}
					<div class="flex flex-col gap-2">
						{#each messages as m, i (i)}
							<ChatMessage from="user">{m}</ChatMessage>
						{/each}
					</div>
				{/if}
				<InputMessage
					bind:value={handlerValue}
					onSend={(text) => {
						if (text) messages = [...messages, text];
						handlerValue = '';
					}}
					placeholder="Press Enter to send. Shift+Enter for newline."
				/>
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Disabled">
		<ComponentPreview code={disabledCode} minHeightClass="min-h-[280px]">
			<div class="w-full max-w-xl">
				<InputMessage value="This composer is disabled" onValueChange={() => {}} disabled />
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="API Reference">
		<h3
			class="text-site-subtitle text-foreground mb-2 mt-4"
			style:font-variation-settings={fontWeights.semibold}
		>
			InputMessage
		</h3>
		<PropsTable props={inputMessageProps} />
		<h3
			class="text-site-subtitle text-foreground mb-2 mt-6"
			style:font-variation-settings={fontWeights.semibold}
		>
			MessageScroller
		</h3>
		<PropsTable props={scrollerProps} />
		<h3
			class="text-site-subtitle text-foreground mb-2 mt-6"
			style:font-variation-settings={fontWeights.semibold}
		>
			MessageScrollerItem
		</h3>
		<PropsTable props={scrollerItemProps} />
		<h3
			class="text-site-subtitle text-foreground mb-2 mt-6"
			style:font-variation-settings={fontWeights.semibold}
		>
			MessageScrollerButton
		</h3>
		<PropsTable props={scrollerButtonProps} />
		<h3
			class="text-site-subtitle text-foreground mb-2 mt-6"
			style:font-variation-settings={fontWeights.semibold}
		>
			useMessageScroller
		</h3>
		<PropsTable props={scrollerHookProps} />
	</DocSection>
</DocPage>
