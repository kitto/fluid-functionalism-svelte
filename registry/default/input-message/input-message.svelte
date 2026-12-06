<!-- Ported from mickadesign/fluid-functionalism registry/default/input-message.tsx @ 033f95e7 (InputMessage) -->
<script lang="ts">
	import { untrack } from 'svelte';
	import { cn } from '#lib/utils.js';
	import { KeyCap } from '#lib/key-cap/index.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { spring } from '#lib/springs.js';
	import { omit } from '#lib/omit.js';
	import {
		motion,
		motionStyle,
		presence,
		presenceGroup,
		reorderGroup,
		useReducedMotion,
		type MotionProps,
	} from '#lib/motion/index.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { SizeProvider, useSize, fieldTouchClass } from '#lib/size-context/index.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { surfaceClasses } from '#lib/surface-classes.js';
	import { SurfaceProvider } from '#lib/surface-context/index.js';
	import { useFluidHover } from '#lib/hooks/use-fluid-hover.svelte.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { TooltipGroup } from '#lib/components/ui/tooltip/index.js';
	import { FluidHoverHighlight } from '#lib/components/ui/fluid-hover-highlight/index.js';
	import FilePreviewTile from './file-preview-tile.svelte';
	import QueuedRow from './queued-row.svelte';
	import SuggestionRow from './suggestion-row.svelte';
	import {
		DEFAULT_ACCEPT,
		nextQueuedId,
		useIsTouch,
		useRegionHeight,
		type InputMessageProps,
		type InputMessageSlotContext,
		type QueuedMessage,
	} from './input-message.svelte.js';

	// ─── InputMessage ─────────────────────────────────────────────────────────

	let {
		size,
		value = $bindable(),
		onValueChange,
		onSend,
		placeholder = 'Ask me anything…',
		leftSlot,
		rightSlot,
		disabled,
		minRows = 1,
		maxRows = 8,
		clickToFocus = true,
		sendLabel = 'Send',
		files,
		onFilesChange,
		accept = DEFAULT_ACCEPT,
		maxFiles,
		filePreviewSize = 80,
		textareaProps,
		status,
		onStop,
		queue,
		onQueueChange,
		showQueue = true,
		history = [],
		placeholderSuggestion,
		suggestions,
		class: className,
		style,
		ref = $bindable(null),
		...props
	}: InputMessageProps = $props();

	/** Svelte: `value` is bindable; every change also goes to onValueChange. */
	function setValue(next: string) {
		value = next;
		onValueChange?.(next);
	}

	const shape = useShape();
	const sizeClasses = useSize(() => size);
	const compactStep = $derived(sizeClasses.variant === 'compact');
	const icons = useIcons();
	const ArrowUpIcon = $derived(icons['arrow-up']);
	const reduceMotion = $derived.by(useReducedMotion());
	const isTouch = $derived.by(useIsTouch());

	let textareaRef = $state<HTMLTextAreaElement | null>(null);
	let fileInputRef = $state<HTMLInputElement | null>(null);
	let focusVisible = $state(false);
	let dragOver = $state(false);
	let hovered = $state(false);

	// Split out onFocus/onBlur so the rest-spread onto the textarea can't
	// clobber the composed handlers below, and className so it merges with
	// the field's own classes instead of replacing them.
	const textareaDescribedBy = $derived(textareaProps?.['aria-describedby']);
	const textareaClassName = $derived(textareaProps?.class);
	const restTextareaProps = $derived(
		omit(textareaProps ?? {}, ['aria-describedby', 'class', 'onfocus', 'onblur']),
	);

	const filesArr = $derived(files ?? []);
	const supportsFiles = $derived(onFilesChange !== undefined);

	// Queue is active only when both the status is controlled and a change
	// handler is wired — same opt-in shape as `supportsFiles`.
	const queueArr = $derived(queue ?? []);
	// Always-current view of the queue, so enqueue/edit/remove/move read the
	// latest value even if a handler closure is stale (e.g. two submits land
	// before the controlled `queue` prop round-trips back).
	// Svelte: handlers read the prop itself, which is always current.
	const queueNow = () => untrack(() => queueArr);
	const supportsQueue = $derived(status !== undefined && onQueueChange !== undefined);
	// Busy: a reply is on its way or arriving.
	const streaming = $derived(status === 'streaming' || status === 'submitted');
	let liveMsg = $state('');

	// Sent-message history navigation (readline-style). `historyIndex` is null
	// when not browsing; `draftBeforeHistory` stashes the in-progress text so
	// ArrowDown past the newest entry restores it.
	let historyIndex = $state<number | null>(null);
	let draftBeforeHistory = '';

	// Suggested prompts. The list only shows while the draft is empty, and
	// `activeSuggestion` is the highlighted row — focus never leaves the
	// textarea (aria-activedescendant points at the highlighted option).
	// Highlight state lives in the fluid-hover system so pointer and
	// keyboard drive the same sliding bg-hover overlay (Dropdown's pattern):
	// mouse movement resolves the nearest row, ↓/↑ set the index directly.
	const suggestionsArr = $derived(suggestions ?? []);
	const suggestionsOpen = $derived(suggestionsArr.length > 0 && value === '');
	let suggestionListRef = $state<HTMLDivElement | null>(null);
	// Pixel heights for the three collapsible regions (see useRegionHeight).
	const filesRegion = useRegionHeight();
	const queueRegion = useRegionHeight();
	const suggestionsRegion = useRegionHeight();
	const suggestionHover = useFluidHover(() => suggestionListRef);
	const activeSuggestion = $derived(suggestionHover.activeIndex);
	const setActiveSuggestion = suggestionHover.setActiveIndex;

	// Rows stay registered while the list is closed, so their rects are from
	// a hidden layout: re-measure on open. The highlight waits for it.
	$effect(() => {
		if (suggestionsOpen) untrack(() => suggestionHover.remeasure());
	});
	const uid = $props.id();
	const suggestionListId = `${uid}-suggestions`;
	const ghostHintId = `${uid}-ghost`;
	const showGhost = $derived(
		!!placeholderSuggestion && value === '' && !(dragOver && supportsFiles),
	);

	$effect(() => {
		if (!suggestionsOpen) untrack(() => setActiveSuggestion(null));
	});

	// Fill a suggested prompt into the composer (Tab / Enter / click). Fills
	// only — the user still reviews and sends.
	function acceptSuggestion(text: string) {
		setActiveSuggestion(null);
		historyIndex = null;
		setValue(text);
		requestAnimationFrame(() => {
			const el = textareaRef;
			if (!el) return;
			el.focus();
			el.setSelectionRange(el.value.length, el.value.length);
		});
	}

	// Parsed line-height, cached per textarea element — getComputedStyle on
	// every keystroke is needless work when the value only changes with font
	// or zoom changes.
	let lineHeightCache: { el: HTMLTextAreaElement; value: number } | null = null;

	function resizeTextarea() {
		const el = textareaRef;
		if (!el) return;
		el.style.height = 'auto';
		let cache = lineHeightCache;
		if (!cache || cache.el !== el) {
			const lineHeight = parseFloat(getComputedStyle(el).lineHeight);
			cache = { el, value: Number.isNaN(lineHeight) ? 20 : lineHeight };
			lineHeightCache = cache;
		}
		const min = cache.value * minRows;
		const max = cache.value * maxRows;
		const next = Math.min(Math.max(el.scrollHeight, min), max);
		el.style.height = `${next}px`;
		el.style.overflowY = el.scrollHeight > max ? 'auto' : 'hidden';
	}

	$effect(() => {
		void value;
		void minRows;
		void maxRows;
		void textareaRef;
		untrack(resizeTextarea);
	});

	// Re-measure when the textarea's width changes. The mount-time pass can
	// run while an ancestor is still laid out at (near-)zero width — the
	// wrapped placeholder then reads as many lines and pins the height at
	// maxRows until the next value change. Width-gated so the observer
	// doesn't loop on its own height writes.
	$effect(() => {
		const el = textareaRef;
		void minRows;
		void maxRows;
		if (!el || typeof ResizeObserver === 'undefined') return;
		let lastWidth = el.offsetWidth;
		const ro = new ResizeObserver(() => {
			const width = el.offsetWidth;
			if (width === lastWidth) return;
			lastWidth = width;
			resizeTextarea();
		});
		ro.observe(el);
		return () => ro.disconnect();
	});

	const trimmed = $derived(value.trim());
	const canSend = $derived(!disabled && (trimmed.length > 0 || filesArr.length > 0));

	// Edge = the box-shadow's 1px ring, recoloured in place per state so the
	// stroke gains contrast without ever appearing to thicken (no second
	// border band layered beside it). The drop (`0 1px 1px`) is kept so the
	// composer holds its lift across states. Applied inline (not via a Tailwind
	// `shadow-*` utility, which mangles multi-layer arbitrary values) with the
	// precedence drag > focus > hover; when none are active, the className's
	// `shadow-surface-2` supplies the resting edge.
	const EDGE_DROP = '0 1px 1px -0.5px var(--shadow-color)';
	const edgeShadow = $derived(
		dragOver
			? `0 0 0 1px var(--fluid-accent, #6B97FF), ${EDGE_DROP}`
			: focusVisible
				? `0 0 0 1px color-mix(in oklab, var(--foreground) 20%, transparent), ${EDGE_DROP}`
				: hovered && clickToFocus && !disabled
					? `0 0 0 1px var(--border), ${EDGE_DROP}`
					: undefined,
	);

	function handleSend() {
		if (!canSend) return;
		historyIndex = null;
		// While the assistant is streaming, a submit enqueues instead of sending:
		// snapshot the draft (text + currently-attached files) into a queue item,
		// then clear the composer and keep focus.
		if (streaming && supportsQueue) {
			const item: QueuedMessage = {
				id: nextQueuedId(),
				text: trimmed,
				files: filesArr,
			};
			onQueueChange?.([...queueNow(), item]);
			setValue('');
			if (supportsFiles) onFilesChange?.([]);
			requestAnimationFrame(() => textareaRef?.focus());
			return;
		}
		onSend?.(trimmed, filesArr);
	}

	const handleStop = () => onStop?.();

	// Auto-dispatch: on the streaming → idle edge (whether the response
	// finished on its own or the user pressed Stop), fire the head of the
	// queue and drop it. The consumer is expected to set status back to
	// "streaming" inside onSend, which re-arms this for the next item.
	let prevBusy = untrack(() => streaming);
	let prevStatus = untrack(() => status);
	$effect(() => {
		const busy = streaming;
		const current = status;
		const queued = supportsQueue;
		const items = queueArr;
		untrack(() => {
			const wasBusy = prevBusy;
			const wasError = prevStatus === 'error';
			prevBusy = busy;
			prevStatus = current;
			if (!queued) return;
			// Released when a reply ends, and when an error is cleared: otherwise
			// the queue stayed parked after an error and the next typed message
			// went out ahead of the older queued ones.
			const released = !busy && current !== 'error' && (wasBusy || wasError);
			if (released && items.length > 0) {
				const [next, ...rest] = items;
				onQueueChange?.(rest);
				onSend?.(next.text, next.files, { queuedId: next.id });
				liveMsg = `Message sent.${rest.length ? ` ${rest.length} still queued.` : ''}`;
			}
		});
	});

	// ── Queue item actions ────────────────────────────────────────────
	function editQueued(item: QueuedMessage) {
		if (!supportsQueue) return;
		// Silent replace: pull the item out of the queue into the composer,
		// overwriting any current draft. Re-sending re-queues it to the end.
		historyIndex = null;
		setValue(item.text);
		if (supportsFiles) {
			onFilesChange?.(maxFiles != null ? item.files.slice(0, maxFiles) : item.files);
		}
		onQueueChange?.(queueNow().filter((q) => q.id !== item.id));
		requestAnimationFrame(() => {
			const el = textareaRef;
			if (!el) return;
			el.focus();
			el.setSelectionRange(el.value.length, el.value.length);
		});
	}

	const removeQueued = (item: QueuedMessage) =>
		onQueueChange?.(queueNow().filter((q) => q.id !== item.id));

	function moveQueued(item: QueuedMessage, dir: -1 | 1) {
		const cur = queueNow();
		const i = cur.findIndex((q) => q.id === item.id);
		const j = i + dir;
		if (i < 0 || j < 0 || j >= cur.length) return;
		const next = [...cur];
		[next[i], next[j]] = [next[j], next[i]];
		onQueueChange?.(next);
	}

	// Send button morph: Stop (streaming + empty draft) → Queue (streaming +
	// draft) → Send (idle). Send and Queue share the arrow-up glyph; only the
	// Stop⇄arrow swap animates.
	const buttonMode = $derived<'send' | 'queue' | 'stop'>(
		!streaming ? 'send' : canSend && supportsQueue ? 'queue' : onStop ? 'stop' : 'send',
	);
	const buttonLabel = $derived(
		buttonMode === 'stop' ? 'Stop' : buttonMode === 'queue' ? 'Queue message' : sendLabel,
	);

	function setCaretEnd() {
		requestAnimationFrame(() => {
			const el = textareaRef;
			if (el) el.setSelectionRange(el.value.length, el.value.length);
		});
	}

	function handleKeyDown(e: KeyboardEvent & { currentTarget: HTMLTextAreaElement }) {
		if (e.isComposing) return;

		// Suggested prompts: plain ArrowDown moves the highlight into / down
		// the list, ArrowUp walks it back up (then out, returning to plain
		// textarea behavior), Enter fills the highlighted prompt, Escape
		// drops the highlight. With no highlight, ArrowUp still falls through
		// to history recall below.
		if (suggestionsOpen && !e.shiftKey && !e.altKey && !e.metaKey && !e.ctrlKey) {
			if (e.key === 'ArrowDown') {
				e.preventDefault();
				setActiveSuggestion((prev) =>
					prev == null ? 0 : Math.min(prev + 1, suggestionsArr.length - 1),
				);
				return;
			}
			if (activeSuggestion != null) {
				if (e.key === 'ArrowUp') {
					e.preventDefault();
					setActiveSuggestion(activeSuggestion === 0 ? null : activeSuggestion - 1);
					return;
				}
				if (e.key === 'Enter') {
					e.preventDefault();
					acceptSuggestion(suggestionsArr[activeSuggestion]);
					return;
				}
				if (e.key === 'Escape') {
					e.preventDefault();
					setActiveSuggestion(null);
					return;
				}
			}
		}

		// Tab fills the suggested placeholder prompt into the empty composer
		// (Shift+Tab still moves focus backward, and once the draft is
		// non-empty Tab resumes normal focus traversal).
		if (e.key === 'Tab' && !e.shiftKey && placeholderSuggestion && value === '') {
			e.preventDefault();
			acceptSuggestion(placeholderSuggestion);
			return;
		}

		// Readline-style history. Only plain ArrowUp/ArrowDown navigate (no
		// modifiers), and only when the caret is on the first/last line so
		// multi-line editing still works normally.
		if (
			history.length > 0 &&
			(e.key === 'ArrowUp' || e.key === 'ArrowDown') &&
			!e.shiftKey &&
			!e.altKey &&
			!e.metaKey &&
			!e.ctrlKey
		) {
			const el = e.currentTarget;
			const caret = el.selectionStart ?? 0;
			const end = el.selectionEnd ?? caret;
			if (e.key === 'ArrowUp' && !value.slice(0, caret).includes('\n')) {
				const start = historyIndex == null ? history.length : historyIndex;
				if (start > 0) {
					e.preventDefault();
					if (historyIndex == null) draftBeforeHistory = value;
					const ni = start - 1;
					historyIndex = ni;
					setValue(history[ni]);
					setCaretEnd();
				}
				return;
			}
			if (e.key === 'ArrowDown' && historyIndex != null && !value.slice(end).includes('\n')) {
				e.preventDefault();
				const ni = historyIndex + 1;
				if (ni >= history.length) {
					historyIndex = null;
					setValue(draftBeforeHistory);
				} else {
					historyIndex = ni;
					setValue(history[ni]);
				}
				setCaretEnd();
				return;
			}
		}

		if (e.key === 'Enter' && !e.shiftKey) {
			e.preventDefault();
			handleSend();
		}
	}

	function handleContainerMouseDown(e: MouseEvent) {
		if (!clickToFocus || disabled) return;
		const target = e.target as HTMLElement;
		if (target === textareaRef) return;
		if (
			target.closest(
				'button, a, input, select, textarea, [contenteditable], [role="button"], [data-im-queue]',
			)
		) {
			return;
		}
		e.preventDefault();
		textareaRef?.focus();
	}

	// ── File helpers ──────────────────────────────────────────────────
	const acceptTokens = $derived(
		accept
			.split(',')
			.map((s) => s.trim())
			.filter(Boolean),
	);

	const matchesAccept = (file: File) =>
		// An empty accept, like the native attribute, takes any file.
		acceptTokens.length === 0 ||
		acceptTokens.some((token) => {
			if (token === '*/*') return true;
			if (token.endsWith('/*')) return file.type.startsWith(token.slice(0, -1));
			if (token.startsWith('.')) return file.name.toLowerCase().endsWith(token.toLowerCase());
			return file.type === token;
		});

	function addFiles(incoming: File[]) {
		if (!onFilesChange) return;
		// Identity key for dedup: name + size + lastModified is unique enough
		// to catch "user dropped the same file twice" without false positives
		// on legitimately distinct files (different bytes ⇒ different size).
		const fingerprint = (f: File) => `${f.name}-${f.size}-${f.lastModified}`;
		const existing = new Set(filesArr.map(fingerprint));
		const accepted: File[] = [];
		for (const f of incoming) {
			if (!matchesAccept(f)) continue;
			const fp = fingerprint(f);
			if (existing.has(fp)) continue;
			existing.add(fp);
			accepted.push(f);
		}
		if (!accepted.length) return;
		const next = [...filesArr, ...accepted];
		onFilesChange(maxFiles != null ? next.slice(0, maxFiles) : next);
	}

	function removeFile(idx: number) {
		if (!onFilesChange) return;
		onFilesChange(filesArr.filter((_, i) => i !== idx));
	}

	function openFilePicker(overrideAccept?: string) {
		const el = fileInputRef;
		if (!el) return;
		// Temporarily narrow `accept` for this invocation (e.g. "image/*").
		// Reset after the click so subsequent native invocations still honor
		// the component-level accept.
		if (overrideAccept) {
			el.accept = overrideAccept;
			el.click();
			// Restore on next tick — the picker dialog reads `accept` synchronously.
			queueMicrotask(() => {
				if (fileInputRef) fileInputRef.accept = accept;
			});
			return;
		}
		el.click();
	}

	// ── Slot rendering ────────────────────────────────────────────────
	const slotCtx = $derived<InputMessageSlotContext>({ openFilePicker, files: filesArr });

	// ── Drag-and-drop ────────────────────────────────────────────────
	function handleDragOver(e: DragEvent) {
		if (!supportsFiles || disabled || !e.dataTransfer) return;
		// Only treat as a file drag — text/HTML drags shouldn't trigger.
		if (!Array.from(e.dataTransfer.types).includes('Files')) return;
		e.preventDefault();
		e.dataTransfer.dropEffect = 'copy';
		dragOver = true;
	}

	function handleDragLeave(e: DragEvent & { currentTarget: HTMLDivElement }) {
		const wrapper = e.currentTarget;
		const next = e.relatedTarget as Node | null;
		if (next && wrapper.contains(next)) return;
		dragOver = false;
	}

	function handleDrop(e: DragEvent) {
		e.preventDefault();
		dragOver = false;
		if (!supportsFiles || disabled) return;
		addFiles(Array.from(e.dataTransfer?.files ?? []));
	}

	function handleFileInputChange(e: Event & { currentTarget: HTMLInputElement }) {
		const input = e.currentTarget;
		if (!input.files) return;
		addFiles(Array.from(input.files));
		input.value = ''; // Allow re-selecting the same file.
	}

	// Svelte: AnimatePresence initial={false}. Regions present when the composer mounts, and
	// tiles and rows present when their region mounts, skip their entrance.
	const regions = presenceGroup();
	const tiles = presenceGroup();
	const rows = presenceGroup();
	// Svelte: the queue's Reorder.Group.
	const reorder = reorderGroup<QueuedMessage>(() => ({
		axis: 'y',
		values: queueArr,
		onReorder: (next) => onQueueChange?.(next),
	}));
	const regionTransition = { ...spring.moderate, bounce: 0 };

	// Svelte: AnimatePresence mode="wait" initial={false} over the send glyph. The glyph on
	// screen is `shownGlyph`; when the mode's glyph changes it plays its exit, and only then
	// gives way to the new one. A glyph that comes back while leaving animates back.
	const glyphKey = $derived(buttonMode === 'stop' ? 'stop' : 'arrow');
	let shownGlyph = $state(untrack(() => glyphKey));
	const glyphLeaving = $derived(shownGlyph !== glyphKey);
	let glyphSwapped = false;
	const filesMotion = (): MotionProps => ({
		initial: regions.initial({ height: 0, opacity: 0 }),
		animate: { height: filesRegion.height ?? 0, opacity: 1 },
		transition: regionTransition,
	});
	const queueMotion = (): MotionProps => ({
		initial: regions.initial({ height: 0, opacity: 0 }),
		animate: { height: queueRegion.height ?? 0, opacity: 1 },
		transition: regionTransition,
	});
	const glyphMotion = (): MotionProps =>
		glyphLeaving
			? {
					animate: reduceMotion
						? { opacity: 0 }
						: { opacity: 0, scale: 0.6, transition: spring.fast.exit },
					transition: spring.fast,
					onAnimationComplete: () => {
						glyphSwapped = true;
						shownGlyph = glyphKey;
					},
				}
			: {
					initial: glyphSwapped
						? reduceMotion
							? { opacity: 0 }
							: { opacity: 0, scale: 0.6 }
						: false,
					animate: { opacity: 1, scale: 1 },
					transition: spring.fast,
				};
	const suggestionsMotion = (): MotionProps => ({
		initial: regions.initial({ height: 0, opacity: 0 }),
		animate: { height: suggestionsRegion.height ?? 0, opacity: 1 },
		transition: regionTransition,
	});
</script>

{#snippet composer()}
	<div
		bind:this={ref}
		{@attach regions.attach}
		onmousedown={handleContainerMouseDown}
		ondragover={handleDragOver}
		ondragleave={handleDragLeave}
		ondrop={handleDrop}
		class={cn(
			// The edge is the box-shadow's hairline ring (from surface-2), not a
			// border. State changes recolor that same 1px ring in place rather
			// than layering a second colored border beside it — so hover / focus
			// bump *contrast* without ever appearing to thicken the stroke.
			'flex flex-col gap-1 p-2 transition-[box-shadow,color] duration-80',
			surfaceClasses(2, 2),
			shape.container,
			clickToFocus && !disabled && 'cursor-text',
			disabled && 'opacity-50 pointer-events-none',
			className,
		)}
		style={edgeShadow ? `box-shadow: ${edgeShadow};${style ? ` ${style}` : ''}` : style}
		onmouseenter={() => (hovered = true)}
		onmouseleave={() => (hovered = false)}
		{...props}
	>
		<SurfaceProvider value={2}>
			{#if supportsFiles}
				<input
					bind:this={fileInputRef}
					type="file"
					{accept}
					multiple={maxFiles == null || maxFiles > 1}
					class="hidden"
					onchange={handleFileInputChange}
					aria-hidden="true"
					tabindex={-1}
				/>
			{/if}

			<!-- Attached files preview row — sits above the textarea.
			     The outer motion.div animates the row's height (collapsing the
			     whole component height) when files appear / disappear.
			     The inner `mode="popLayout"` AnimatePresence pulls a removing
			     tile out of layout flow so siblings can slide into the gap
			     without fighting its exit anim. Keys are purely file-identity
			     (no index) so removing the first file doesn't re-key — and
			     remount — every surviving sibling. -->
			{#if filesArr.length > 0}
				<div
					style={motionStyle(filesMotion)}
					{@attach motion(filesMotion)}
					out:presence={{ exit: { height: 0, opacity: 0 }, transition: regionTransition }}
					class="overflow-hidden"
				>
					<div {@attach filesRegion.ref} {@attach tiles.attach} class="flex flex-wrap gap-2 pb-1">
						<!-- One "Remove" bubble glides from tile to tile. -->
						<TooltipGroup>
							{#each filesArr as file, i (`${file.name}-${file.size}-${file.lastModified}`)}
								<FilePreviewTile
									{file}
									onRemove={() => removeFile(i)}
									size={filePreviewSize}
									{isTouch}
									initial={tiles.initial}
								/>
							{/each}
						</TooltipGroup>
					</div>
				</div>
			{/if}

			<!-- Queued messages — reorderable rows above the textarea. The outer
			     motion.div collapses the region height when the queue empties;
			     the Reorder.Group handles drag-reorder (top = next to dispatch)
			     and AnimatePresence handles per-row enter/exit. -->
			{#if supportsQueue && showQueue}
				{#if queueArr.length > 0}
					<div
						style={motionStyle(queueMotion)}
						{@attach motion(queueMotion)}
						out:presence={{ exit: { height: 0, opacity: 0 }, transition: regionTransition }}
						class="overflow-hidden"
					>
						<ul
							{@attach queueRegion.ref}
							{@attach reorder.attach}
							{@attach rows.attach}
							data-im-queue
							class="flex flex-col gap-1 pb-1"
						>
							{#each queueArr as item, i (item.id)}
								<QueuedRow
									{item}
									index={i}
									total={queueArr.length}
									{reduceMotion}
									{isTouch}
									onEdit={editQueued}
									onRemove={removeQueued}
									onMove={moveQueued}
									reorderItem={reorder.item}
									initial={rows.initial}
								/>
							{/each}
						</ul>
					</div>
				{/if}
			{/if}

			<div class="relative">
				<!-- Svelte: oninput for React's onChange. -->
				<textarea
					bind:this={textareaRef}
					{value}
					oninput={(e) => {
						// Real typing exits history mode (recall sets the value
						// programmatically, which doesn't fire onChange) and drops
						// any suggestion highlight.
						historyIndex = null;
						setActiveSuggestion(null);
						setValue(e.currentTarget.value);
					}}
					onkeydown={handleKeyDown}
					onfocus={(e) => {
						// Compose the consumer's textareaProps handlers with the internal
						// focus-visible tracking (the spread below would otherwise
						// overwrite these).
						if (e.currentTarget.matches(':focus-visible')) focusVisible = true;
						textareaProps?.onfocus?.(e);
					}}
					onblur={(e) => {
						focusVisible = false;
						setActiveSuggestion(null);
						textareaProps?.onblur?.(e);
					}}
					placeholder={dragOver && supportsFiles
						? 'Drop files here to add to chat'
						: placeholderSuggestion
							? undefined // the ghost overlay below renders it
							: placeholder}
					{disabled}
					rows={minRows}
					aria-label={textareaProps?.['aria-label'] ?? 'Message'}
					aria-describedby={[showGhost ? ghostHintId : null, textareaDescribedBy]
						.filter(Boolean)
						.join(' ') || undefined}
					aria-activedescendant={activeSuggestion != null
						? `${suggestionListId}-${activeSuggestion}`
						: undefined}
					class={cn(
						'w-full resize-none rounded-none bg-transparent outline-none',
						'text-foreground placeholder:text-muted-foreground',
						compactStep
							? 'text-[length:var(--fs-subtitle-compact,13px)] leading-[var(--lh-subtitle-compact,18px)] px-1.5 py-1.5'
							: 'text-[length:var(--fs-subtitle,14px)] leading-[var(--lh-subtitle,20px)] px-2 py-2',
						fieldTouchClass,
						textareaClassName,
					)}
					style:font-variation-settings={fontWeights.normal}
					{...restTextareaProps}></textarea>
				<!-- Ghost placeholder: the suggested prompt with a Tab keycap. A
				     real overlay (not the native placeholder) so the keycap can
				     render inline after the text; typography mirrors the textarea
				     exactly so it sits where typed text will. -->
				{#if showGhost}
					<div
						aria-hidden="true"
						class={cn(
							'pointer-events-none absolute inset-0 overflow-hidden text-muted-foreground',
							// Mirror the textarea's step typography exactly so the ghost
							// sits where typed text will, 16px touch size included.
							compactStep
								? 'text-[length:var(--fs-subtitle-compact,13px)] leading-[var(--lh-subtitle-compact,18px)] px-1.5 py-1.5'
								: 'text-[length:var(--fs-subtitle,14px)] leading-[var(--lh-subtitle,20px)] px-2 py-2',
							fieldTouchClass,
						)}
						style:font-variation-settings={fontWeights.normal}
					>
						<!-- One flex line: a suggestion longer than the field truncates
						     with an ellipsis instead of wrapping into the clip (the
						     overlay is inset-0 over a possibly single-row textarea),
						     and the Tab chip never gets cut. -->
						<span class="flex max-w-full items-center gap-1.5">
							<span class="min-w-0 truncate">{placeholderSuggestion}</span>
							<KeyCap class="-translate-y-px">Tab</KeyCap>
						</span>
					</div>
				{/if}
				{#if showGhost}
					<span id={ghostHintId} class="sr-only">
						Suggested prompt: {placeholderSuggestion}. Press Tab to fill the composer with it.
					</span>
				{/if}
			</div>
			<div
				class={cn(
					'flex items-center justify-between',
					// The footer's controls sit one notch below the composer's step:
					// slot content is consumer-authored (usually sm/icon-sm pinned
					// Buttons), so the compact step scales any button in the row —
					// send button included — down to 24px via a scoped override.
					compactStep
						? 'gap-1.5 [&_button]:h-6 [&_button.w-7]:w-6 [&_button]:text-[length:var(--fs-caption-compact,11px)] [&_button]:leading-[var(--lh-caption-compact,14px)]'
						: 'gap-2',
				)}
			>
				<div class="flex items-center gap-1.5 min-w-0">{@render leftSlot?.(slotCtx)}</div>
				<div class="flex items-center gap-1.5 shrink-0">
					{@render rightSlot?.(slotCtx)}
					<Button
						type="button"
						variant="primary"
						size="icon-sm"
						onclick={buttonMode === 'stop' ? handleStop : handleSend}
						disabled={buttonMode === 'stop' ? disabled : !canSend}
						aria-label={buttonLabel}
					>
						{#key shownGlyph}
							<span
								style={motionStyle(glyphMotion)}
								{@attach motion(glyphMotion)}
								class="flex items-center justify-center leading-none"
							>
								{#if shownGlyph === 'stop'}
									<span class="h-3 w-3 rounded-[3px] bg-current"></span>
								{:else}
									<!-- Override icon-sm's small 14px svg — the send glyph reads
									     better a touch larger. `size` matches the attribute to
									     the CSS so the svg box stays centered. -->
									<ArrowUpIcon
										size={compactStep ? 15 : 19}
										class={cn('block', compactStep ? '!h-[15px] !w-[15px]' : '!h-[19px] !w-[19px]')}
									/>
								{/if}
							</span>
						{/key}
					</Button>
				</div>
			</div>

			<!-- Suggested prompts — a listbox under the action bar, shown while
			     the draft is empty. ↓/↑ move the highlight without moving focus
			     (the textarea's aria-activedescendant tracks it); Enter or click
			     fills the composer. The outer motion.div collapses the region's
			     height once typing hides the list; -mx-2 cancels the container
			     padding so the divider runs the composer's full width. Pointer
			     and keyboard share one bg-hover overlay that springs between
			     row rects (fluid-hover, same as Dropdown). -->
			{#if suggestionsArr.length > 0}
				{#if suggestionsOpen}
					<!-- Height-only exit: the region clips shut bottom-up under
					     overflow-hidden, so the divider holds its place until the
					     space actually closes (a simultaneous opacity fade made it
					     vanish mid-collapse, which read as a height glitch).
					     -mt-1 cancels the container's gap-1 above this region and
					     the listbox's mt-2 restores it INSIDE the collapsible
					     area — otherwise that 4px gap sits outside the height
					     animation and snaps away only at unmount. -->
					<div
						style={motionStyle(suggestionsMotion)}
						{@attach motion(suggestionsMotion)}
						out:presence={{ exit: { height: 0 }, transition: regionTransition }}
						class="-mx-2 -mt-1 overflow-hidden"
					>
						<!-- svelte-ignore a11y_click_events_have_key_events, a11y_interactive_supports_focus (focus stays in the textarea, whose keys drive the list) -->
						<div
							bind:this={suggestionListRef}
							{@attach suggestionsRegion.ref}
							role="listbox"
							id={suggestionListId}
							aria-label="Suggested prompts"
							onmouseenter={suggestionHover.handlers.onmouseenter}
							onmousemove={suggestionHover.handlers.onmousemove}
							onmouseleave={suggestionHover.handlers.onmouseleave}
							onclick={suggestionHover.handlers.onclick}
							class="relative mt-2 flex flex-col border-t border-border/60 px-1.5 pt-1.5"
						>
							<!-- Hover / keyboard highlight: one overlay sliding
							     between rows instead of per-row backgrounds. -->
							<FluidHoverHighlight hover={suggestionHover} class={shape.bg} />
							{#each suggestionsArr as s, i (`${s}-${i}`)}
								<SuggestionRow
									text={s}
									index={i}
									active={i === activeSuggestion}
									keyHint={i === 0 && activeSuggestion == null}
									optionId={`${suggestionListId}-${i}`}
									registerItem={suggestionHover.registerItem}
									onSelect={() => acceptSuggestion(s)}
								/>
							{/each}
						</div>
					</div>
				{/if}
			{/if}
			<!-- Politely announces auto-dispatch of queued messages. -->
			<span class="sr-only" role="status" aria-live="polite">{liveMsg}</span>
		</SurfaceProvider>
	</div>
{/snippet}

<!-- A size prop pins the whole composer — inner buttons, rows and queued
     messages included — to one ladder step (matches InputGroup). -->
{#if size}
	<SizeProvider {size}>{@render composer()}</SizeProvider>
{:else}
	{@render composer()}
{/if}
