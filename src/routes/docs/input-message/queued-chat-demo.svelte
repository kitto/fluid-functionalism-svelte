<!-- Ported from mickadesign/fluid-functionalism app/docs/input-message/queued-chat-demo.tsx @ 6c7bfa59 (QueuedChatDemo) -->
<script lang="ts">
	import { tick, untrack } from 'svelte';
	import { InputMessage, type QueuedMessage } from '#lib/components/ui/input-message/index.js';
	import { ChatMessage } from '#lib/components/ui/chat-message/index.js';
	import { ThinkingIndicator } from '#lib/components/ui/thinking-indicator/index.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { layoutCorrect, layoutId } from '#lib/motion/index.js';
	import { spring } from '#lib/springs.js';
	import ComponentPreview, { type PlaybackButton } from '#lib/docs/component-preview.svelte';
	import {
		QueuedStack,
		collapsedStackHeight,
		useQueueCardHeight,
	} from '#lib/components/queued-stack/index.js';
	import { SAMPLE_IMAGE, designNotesPdf } from './art.js';

	type Turn = {
		from: 'user' | 'assistant';
		text: string;
		thinking?: boolean;
		// Set on the demo's seeded turns: already sent when the demo loads, so they
		// skip ChatMessage's entrance.
		seeded?: boolean;
		// Attachments carried through from the composer / dispatched queue item, so
		// the sent bubble shows them inline.
		files?: File[];
		// Set on user turns dispatched from the queue, so the front stack card and
		// the sent bubble share a layoutId and morph.
		id?: string;
		// Svelte: set on a turn that mounted mid-morph. React keeps one ChatMessage per turn
		// across its branches, so the morph branch's `initial={false}` holds after the morph
		// props clear; here the turn keeps that through this flag.
		morph?: boolean;
	};

	/**
	 * Self-contained "queued messages" demo: a streaming reply with a pausable
	 * stepper, a Sonner-style queued stack (collapse/expand, drag-reorder,
	 * double-click edit, attachment thumbnails), and the queued→sent morph. It
	 * loads already paused so the feature reads at a glance.
	 *
	 * `rich` adds the composer chrome from the hero example — an attach dropdown
	 * and a model picker — and enables real attachments so users can queue with
	 * files of their own.
	 */
	// Svelte: upstream's `rich` variant is left out; no page renders it.
	let {
		code,
		minHeightClass = 'h-[440px]',
		placeholder = 'Send while I’m responding to queue a message…',
		placeholderSuggestion,
	}: {
		code: string;
		minHeightClass?: string;
		placeholder?: string;
		/** Tab-fillable ghost placeholder forwarded to the composer. */
		placeholderSuggestion?: string;
	} = $props();

	const queueCardHeight = useQueueCardHeight();
	const cardH = $derived(queueCardHeight());
	const icons = useIcons();
	const ResetIcon = $derived(icons['rotate-ccw']);
	const PlayIcon = $derived(icons.play);
	const PauseIcon = $derived(icons.pause);

	let value = $state('');
	let queue = $state<QueuedMessage[]>([]);
	let chatStatus = $state<'idle' | 'streaming'>('idle');
	let chat = $state<Turn[]>([]);
	// The id of the message currently playing its queued→sent morph. The morph
	// props (layout/layoutId) are applied ONLY to this one, ONLY for the brief
	// transition — then cleared. Otherwise every transcript reflow (a new message
	// appearing below) would re-fire the layout animation and visibly shift the
	// text inside the settled bubble.
	let morphingId = $state<string | null>(null);
	let morphTimer: ReturnType<typeof setTimeout> | null = null;
	$effect(() => () => {
		if (morphTimer) clearTimeout(morphTimer);
	});

	// ── Pausable stepper: drives the in-flight reply (think → stream word-by-
	// word). One reply animates at a time, so a single controller is enough. The
	// playback button pauses/resumes it; the cascade pauses with it, since status
	// only reaches "idle" once a reply finishes streaming.
	let paused = $state(false);
	let pausedNow = false;
	const step: {
		id: ReturnType<typeof setTimeout> | null;
		cb: (() => void) | null;
		remaining: number;
		startedAt: number;
	} = { id: null, cb: null, remaining: 0, startedAt: 0 };

	const fireStep = () => {
		step.id = null;
		const cb = step.cb;
		step.cb = null;
		cb?.();
	};
	const armStep = (cb: () => void, delay: number) => {
		step.cb = cb;
		step.remaining = delay;
		if (pausedNow) return;
		step.startedAt = performance.now();
		step.id = setTimeout(fireStep, delay);
	};
	const clearStep = () => {
		if (step.id != null) clearTimeout(step.id);
		step.id = null;
		step.cb = null;
		step.remaining = 0;
	};
	const pauseAnim = () => {
		if (step.id != null) {
			clearTimeout(step.id);
			step.id = null;
			step.remaining = Math.max(0, step.remaining - (performance.now() - step.startedAt));
		}
		pausedNow = true;
		paused = true;
	};
	const resumeAnim = () => {
		pausedNow = false;
		paused = false;
		if (step.cb != null && step.id == null) {
			step.startedAt = performance.now();
			step.id = setTimeout(fireStep, step.remaining);
		}
	};

	const respond = (text: string, files: File[] = [], queuedId?: string, seeded = false) => {
		const reply = `Replying to “${text}”. Here's a fuller answer that streams in a word at a time so you can watch the queue release the next message.`;
		const morph = !!queuedId && files.length === 0;
		chat = [
			...chat,
			{ from: 'user', text, files, id: queuedId, seeded, morph },
			{ from: 'assistant', text: '', thinking: true, seeded },
		];
		chatStatus = 'streaming';

		// A dispatched (from-queue) text message morphs from its stack card; flag it
		// so the transcript applies the morph props, then release them once the
		// shared-layout transition has settled so later reflows stay static.
		if (queuedId && morph) {
			morphingId = queuedId;
			if (morphTimer) clearTimeout(morphTimer);
			morphTimer = setTimeout(() => (morphingId = null), 450);
		}

		const patchAssistant = (
			fn: (m: { text: string; thinking?: boolean }) => { text: string; thinking?: boolean },
		) => {
			const next = [...chat];
			for (let k = next.length - 1; k >= 0; k--) {
				if (next[k].from === 'assistant') {
					next[k] = { from: 'assistant', ...fn(next[k]) };
					break;
				}
			}
			chat = next;
		};

		const words = reply.split(' ');
		const revealWord = (i: number) => {
			patchAssistant(() => ({
				text: words.slice(0, i + 1).join(' '),
				thinking: false,
			}));
			if (i === words.length - 1) {
				chatStatus = 'idle';
				return;
			}
			armStep(() => revealWord(i + 1), 150);
		};
		armStep(() => revealWord(0), 4000);
	};

	$effect(() => () => clearStep());

	// Attachments for the seeded demo, cached so Reset can rebuild the exact
	// initial state without re-fetching.
	// Svelte: our own picture and PDF (art.ts), made here instead of fetched.
	let demoFiles: File[] = [];

	// Seed (or re-seed) the initial state: a reply paused mid-think with a few
	// messages queued — the first carrying the cached attachments — so the
	// feature reads at a glance and the front card nudges the user to press ▶.
	const loadInitialDemo = () => {
		pausedNow = true;
		paused = true;
		respond('Help me polish the dashboard design', [], undefined, true);
		const [img, pdf] = demoFiles;
		queue = [
			// A message with attachments, a short one, and a longer one.
			{
				id: crypto.randomUUID(),
				text: 'Match these mockups',
				files: img && pdf ? [img, pdf] : [],
			},
			{ id: crypto.randomUUID(), text: 'Tighten the spacing', files: [] },
			{
				id: crypto.randomUUID(),
				text: 'Audit the color contrast across the dashboard and suggest accessible token values',
				files: [],
			},
		];
	};

	// Auto-demo on mount: make the attachments, cache them, then seed the state.
	$effect(() => {
		demoFiles = [
			new File([SAMPLE_IMAGE], 'photo.svg', { type: 'image/svg+xml' }),
			new File([designNotesPdf() as BlobPart], 'design-notes.pdf', {
				type: 'application/pdf',
			}),
		];
		untrack(loadInitialDemo);
	});

	// ── Layout plumbing: float the composer over the transcript, reserve scroll
	// padding under it (+ the collapsed stack), and keep the transcript pinned.
	let inputRef = $state<HTMLDivElement | null>(null);
	let inputH = $state(0);
	$effect(() => {
		const el = inputRef;
		if (!el) return;
		const ro = new ResizeObserver(() => (inputH = el.offsetHeight));
		ro.observe(el);
		inputH = el.offsetHeight;
		return () => ro.disconnect();
	});
	let scrollRef = $state<HTMLDivElement | null>(null);
	$effect(() => {
		void chat;
		void inputH;
		void queue;
		const el = scrollRef;
		// Svelte: InputMessage dispatches the queue from its own effect, after this page's
		// templates ran in that flush, so wait for the new turns to render before pinning.
		if (el) void tick().then(() => (el.scrollTop = el.scrollHeight));
	});

	// Reset returns the preview to its *initial* seeded state (paused mid-reply
	// with the messages queued), not an empty composer.
	const resetDemo = () => {
		clearStep();
		value = '';
		chat = [];
		queue = [];
		chatStatus = 'idle';
		loadInitialDemo();
	};

	const editQueuedMsg = (item: QueuedMessage) => {
		value = item.text;
		queue = queue.filter((x) => x.id !== item.id);
		requestAnimationFrame(() => {
			const el = inputRef?.querySelector('textarea');
			if (el) {
				el.focus();
				el.setSelectionRange(el.value.length, el.value.length);
			}
		});
	};
	const removeQueuedMsg = (item: QueuedMessage) => {
		queue = queue.filter((x) => x.id !== item.id);
	};

	// ── Stack geometry: the shared QueuedStack owns interaction; the demo only
	// needs the collapsed pile height to reserve transcript padding.
	const stackCount = $derived(queue.length);
	const collapsedStackH = $derived(collapsedStackHeight(stackCount, cardH));

	const playbackButton = $derived<PlaybackButton | undefined>(
		paused
			? { icon: playGlyph, tooltip: 'Resume', onClick: resumeAnim }
			: chatStatus === 'streaming'
				? { icon: pauseGlyph, tooltip: 'Pause', onClick: pauseAnim }
				: chat.length > 0 || queue.length > 0
					? { icon: resetGlyph, tooltip: 'Reset', onClick: resetDemo }
					: undefined,
	);
</script>

{#snippet playGlyph()}<PlayIcon size={16} strokeWidth={1.5} />{/snippet}
{#snippet pauseGlyph()}<PauseIcon size={16} strokeWidth={1.5} />{/snippet}
{#snippet resetGlyph()}<ResetIcon size={16} strokeWidth={1.5} />{/snippet}

<ComponentPreview {code} {minHeightClass} align="bottom" padding="compact" {playbackButton}>
	<div class="relative w-full self-stretch">
		<div bind:this={scrollRef} class="absolute inset-0 overflow-y-auto scrollbar-hide">
			<div
				class="flex min-h-full flex-col justify-start gap-2"
				style:padding-bottom="{inputH + 8 + (stackCount > 0 ? collapsedStackH + 8 : 0)}px"
			>
				<!-- Svelte: one ChatMessage per turn, as React keeps one across the thinking, morph and
				     settled branches (same key, same type), so none of them replays the entrance. -->
				{#each chat as m, i (i)}
					{@const morphing = !!m.id && m.id === morphingId}
					<!-- Text-only dispatch, mid-morph → shared-layout morph from the
					     front card (text scale-corrected so it doesn't stretch). The
					     morph props are dropped once `morphingId` clears, so a settled
					     bubble no longer re-animates its layout when the transcript
					     reflows underneath it.
					     Settled messages, idle/assistant turns, or a dispatch that
					     carries attachments. Attachment cards skip the box-scale morph
					     (it squishes the thumbnails + text since the card lays them out
					     inline and the bubble stacks them) and fade in cleanly. -->
					<ChatMessage
						from={m.from}
						files={m.thinking || morphing ? undefined : m.files}
						initial={m.seeded || m.morph ? false : undefined}
						{@attach layoutId(() => ({
							id: morphing ? `qm-${m.id}` : undefined,
							transition: spring.moderate,
						}))}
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

		<!-- Queued messages — Sonner-style stack overlaying just above the
		     composer (front card = next to dispatch). Shared with the
		     playground; see queued-stack.tsx. -->
		<QueuedStack
			{queue}
			onQueueChange={(next) => (queue = next)}
			onEdit={editQueuedMsg}
			onRemove={removeQueuedMsg}
			bottom={inputH + 8}
			morphLayoutId={(item) => `qm-${item.id}`}
		/>

		<InputMessage
			bind:ref={inputRef}
			class="absolute inset-x-0 bottom-0"
			bind:value
			status={chatStatus}
			{queue}
			onQueueChange={(next) => (queue = next)}
			showQueue={false}
			history={chat.filter((m) => m.from === 'user').map((m) => m.text)}
			onSend={(text, files, meta) => {
				if (text) respond(text, files, meta?.queuedId);
				// Only clear the composer for an actual user submit. A queued
				// dispatch (meta.queuedId) carries its own text/files and must
				// leave any in-progress draft the user is typing untouched.
				if (!meta?.queuedId) {
					value = '';
				}
			}}
			onStop={() => {
				clearStep();
				pausedNow = false;
				paused = false;
				const next = [...chat];
				for (let k = next.length - 1; k >= 0; k--) {
					if (next[k].from === 'assistant') {
						if (next[k].thinking || next[k].text === '') {
							next[k] = { from: 'assistant', text: 'Stopped.' };
						} else {
							next[k] = { ...next[k], thinking: false };
						}
						break;
					}
				}
				chat = next;
				chatStatus = 'idle';
			}}
			{placeholder}
			{placeholderSuggestion}
		/>
	</div>
</ComponentPreview>
