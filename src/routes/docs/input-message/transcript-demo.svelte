<!-- Ported from mickadesign/fluid-functionalism app/docs/input-message/transcript-demo.tsx @ 6c7bfa59 (TranscriptDemo) -->
<script lang="ts">
	/** A transcript with a scripted reply: every send streams the same answer
	 *  word by word, so the follow and anchor behaviors can be tried by hand. */
	import {
		MessageScroller,
		MessageScrollerButton,
		MessageScrollerContent,
		MessageScrollerItem,
	} from '#lib/components/ui/message-scroller/index.js';
	import { ChatMessage } from '#lib/components/ui/chat-message/index.js';
	import { InputMessage } from '#lib/components/ui/input-message/index.js';
	import { ThinkingIndicator } from '#lib/components/ui/thinking-indicator/index.js';

	type Turn = { id: string; from: 'user' | 'assistant'; text: string };

	const HISTORY: Turn[] = [
		{ id: 'h1', from: 'user', text: 'Why do chat apps scroll so badly?' },
		{
			id: 'h2',
			from: 'assistant',
			text: 'Mostly because the page has two jobs that pull against each other. It has to keep up with text that is still arriving, and it has to stay still while you read.',
		},
		{ id: 'h3', from: 'user', text: 'What does a good one do?' },
		{
			id: 'h4',
			from: 'assistant',
			text: 'It follows the reply only while you are at the bottom. The moment you scroll up it lets go, and it gives you one button to come back.',
		},
	];

	const REPLY =
		'Your message moves to the top of the view, with a sliver of the last reply above it so you keep your place. The answer then grows underneath without pushing anything. Once it is longer than the view, the page starts following it, and it keeps following until you scroll away. Scroll up now and the text keeps arriving, but the view stays where you put it. The button brings you back to the latest line.';

	let turns = $state<Turn[]>(HISTORY);
	let draft = $state('');
	let status = $state<'idle' | 'submitted' | 'streaming'>('idle');
	let timer: ReturnType<typeof setTimeout> | null = null;
	let id = 0;
	// AnimatePresence initial={false}: the history is already sent, so it skips the entrance.
	const seeded = new Set(HISTORY.map((t) => t.id));

	const clear = () => {
		if (timer) clearTimeout(timer);
		timer = null;
	};
	$effect(() => clear);

	const send = (text: string) => {
		if (!text) return;
		clear();
		const n = ++id;
		const replyId = `a${n}`;
		turns = [...turns, { id: `u${n}`, from: 'user', text }];
		draft = '';
		status = 'submitted';
		const words = REPLY.split(' ');
		let shown = 0;
		const tick = () => {
			shown += 1;
			const partial = words.slice(0, shown).join(' ');
			status = 'streaming';
			const rest = turns.filter((t) => t.id !== replyId);
			turns = [...rest, { id: replyId, from: 'assistant', text: partial }];
			if (shown < words.length) {
				timer = setTimeout(tick, 45);
			} else {
				timer = null;
				status = 'idle';
			}
		};
		timer = setTimeout(tick, 600);
	};
</script>

<div class="flex h-[440px] w-full max-w-[520px] flex-col gap-3">
	<MessageScroller class="flex-1" viewportClassName="px-1 py-2">
		<MessageScrollerContent class="gap-2">
			{#each turns as turn (turn.id)}
				<MessageScrollerItem anchor={turn.from === 'user'}>
					<ChatMessage from={turn.from} initial={seeded.has(turn.id) ? false : undefined}
						>{turn.text}</ChatMessage
					>
				</MessageScrollerItem>
			{/each}
			{#if status === 'submitted'}<ThinkingIndicator />{/if}
		</MessageScrollerContent>
		<MessageScrollerButton />
	</MessageScroller>
	<InputMessage
		bind:value={draft}
		onSend={send}
		{status}
		onStop={() => {
			clear();
			status = 'idle';
		}}
		placeholderSuggestion="How does the scrolling work?"
	/>
</div>
