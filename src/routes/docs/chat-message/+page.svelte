<!-- Ported from mickadesign/fluid-functionalism app/docs/chat-message/page.tsx @ 6c7bfa59 -->
<script lang="ts">
	// Svelte: the code samples are Svelte. AnimatePresence initial={false} is
	// `initial={false}` on each message. The long messages are strings, so the formatter
	// can't wrap them: the bubble keeps line breaks (whitespace-pre-wrap) where JSX folds them.
	import { ChatMessage } from '#lib/components/ui/chat-message/index.js';
	import ComponentPreview from '#lib/docs/component-preview.svelte';
	import PropsTable from '#lib/docs/props-table.svelte';
	import DocPage from '#lib/docs/doc-page.svelte';
	import DocSection from '#lib/docs/doc-section.svelte';
	import { chatMessageProps } from '#lib/docs/api/chat-message.js';
	import MessageActions from './message-actions.svelte';
	import { SAMPLE_IMAGE } from './art.js';
	import { attachmentsCode, conversationCode, rolesCode } from './code.js';

	// A real File so the attachments demo renders an actual thumbnail, made at
	// mount, as upstream fetches its sample picture then.
	let sampleFiles = $state<File[]>([]);
	$effect(() => {
		sampleFiles = [new File([SAMPLE_IMAGE], 'avatar.svg', { type: 'image/svg+xml' })];
	});
</script>

<svelte:head>
	<title>ChatMessage · Fluid Functionalism for Svelte</title>
</svelte:head>

{#snippet userActions()}<MessageActions from="user" />{/snippet}
{#snippet assistantActions()}<MessageActions from="assistant" />{/snippet}

<DocPage
	title="ChatMessage"
	slug="chat-message"
	description="A single chat transcript entry with baked-in entrance and layout motion. Right-aligned accent bubble for the user, left-aligned plain text for the assistant, with optional file attachments and a hover-revealed meta row."
>
	<DocSection title="Conversation">
		<ComponentPreview code={conversationCode} minHeightClass="min-h-[220px]">
			<div class="w-full max-w-xl flex flex-col gap-2">
				<ChatMessage from="user" time="Wednesday 6:06 PM" actions={userActions} initial={false}>
					What does &ldquo;good design&rdquo; actually mean? Everyone says it, no one defines it.
				</ChatMessage>
				<ChatMessage from="assistant" actions={assistantActions} initial={false}>
					{"Good design is mostly invisible — you only notice it when it's missing. It's less about how something looks and more about how effortlessly it lets you do what you came to do."}
				</ChatMessage>
				<ChatMessage from="user" time="Wednesday 6:07 PM" actions={userActions} initial={false}>
					So function over form?
				</ChatMessage>
				<ChatMessage from="assistant" actions={assistantActions} initial={false}>
					{'Not quite. Form is part of function — something that feels good to use is, in a real sense, working better. The split between the two is mostly a myth.'}
				</ChatMessage>
				<ChatMessage from="user" time="Wednesday 6:08 PM" actions={userActions} initial={false}>
					That reframes it completely.
				</ChatMessage>
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Roles">
		<ComponentPreview code={rolesCode} minHeightClass="min-h-[160px]">
			<div class="w-full max-w-xl flex flex-col gap-2">
				<ChatMessage from="user" initial={false}>Right-aligned accent bubble.</ChatMessage>
				<ChatMessage from="assistant" initial={false}>Left-aligned, no background.</ChatMessage>
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Attachments">
		<ComponentPreview code={attachmentsCode} minHeightClass="min-h-[200px]">
			<div class="w-full max-w-xl flex flex-col gap-2">
				<ChatMessage from="user" files={sampleFiles} initial={false}>
					Can you use this as my new avatar?
				</ChatMessage>
				<ChatMessage from="assistant" initial={false}>
					Looks great — it&apos;ll crop cleanly into the circle.
				</ChatMessage>
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="API Reference">
		<PropsTable props={chatMessageProps} />
	</DocSection>
</DocPage>
