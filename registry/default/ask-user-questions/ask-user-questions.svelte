<!-- Ported from mickadesign/fluid-functionalism registry/default/ask-user-questions.tsx @ 033f95e7 (AskUserQuestions) -->
<script lang="ts">
	import { untrack } from 'svelte';
	import type { HTMLAttributes, HTMLTextareaAttributes } from 'svelte/elements';
	import {
		Checkbox as CheckboxPrimitive,
		CheckboxGroup as CheckboxGroupPrimitive,
		Field,
		mergeProps,
		Radio as RadioPrimitive,
		RadioGroup as RadioGroupPrimitive,
	} from '@mattpilott/base-ui-svelte';
	import { cn } from '#lib/utils.js';
	import { spring } from '#lib/springs.js';
	import { fontWeights } from '#lib/font-weight.js';
	import {
		layoutPosition,
		motion,
		inlineStyle,
		motionStyle,
		presence,
		presenceGroup,
		type MotionProps,
	} from '#lib/motion/index.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { SizeProvider, useSize, typeClass } from '#lib/size-context/index.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { useFluidHover } from '#lib/hooks/use-fluid-hover.svelte.js';
	import {
		useMergeSplitBlocks,
		useSelectionRuns,
		SelectionBackgrounds,
	} from '#lib/hooks/use-merge-split/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { FluidHoverHighlight } from '#lib/components/ui/fluid-hover-highlight/index.js';
	import ArrowLeftKey from './arrow-left-key.svelte';
	import ArrowRightKey from './arrow-right-key.svelte';
	import Row from './row.svelte';
	import ShortcutChip from './shortcut-chip.svelte';
	import {
		mountedInstances,
		NO_OPTIONS,
		optionKey,
		pointerFocusRedirect,
		questionKey,
		type AskUserAnswer,
		type AskUserQuestionsProps,
	} from './ask-user-questions.js';

	let {
		questions,
		currentIndex: controlledIndex = $bindable(),
		defaultCurrentIndex = 0,
		onCurrentIndexChange,
		answers: controlledAnswers = $bindable(),
		defaultAnswers,
		onAnswersChange,
		onComplete,
		onSkip,
		skipLabel = 'Skip',
		size,
		class: className,
		ref = $bindable(null),
		...rest
	}: AskUserQuestionsProps = $props();

	// Resolve locally with the prop override — this component both consumes
	// the ladder (its own rows and chrome) and re-provides it to nested
	// ladder-aware children (Button etc.) via the SizeProvider wrap below.
	const sizeClasses = useSize(() => size);
	const compact = $derived(sizeClasses.variant === 'compact');

	// ── Controlled / uncontrolled state ──────────────────────────
	let internalIndex = $state(untrack(() => defaultCurrentIndex));
	const isIndexControlled = $derived(controlledIndex !== undefined);
	const index = $derived(isIndexControlled ? (controlledIndex as number) : internalIndex);
	function setIndex(next: number) {
		if (!isIndexControlled) internalIndex = next;
		// Svelte: `currentIndex` is bindable, so a controlled flow writes the new
		// index back to the parent's binding (DIVERGENCES.md).
		else controlledIndex = next;
		onCurrentIndexChange?.(next);
	}

	let internalAnswers = $state<Record<string, AskUserAnswer>>(untrack(() => defaultAnswers ?? {}));
	const isAnswersControlled = $derived(controlledAnswers !== undefined);
	const answers = $derived(
		isAnswersControlled ? (controlledAnswers as Record<string, AskUserAnswer>) : internalAnswers,
	);

	// Svelte: a plain variable the pre-effect refreshes (React: a ref an
	// effect refreshes).
	let answersRef = untrack(() => answers);
	$effect.pre(() => {
		answersRef = answers;
	});

	function writeAnswers(
		updater: (prev: Record<string, AskUserAnswer>) => Record<string, AskUserAnswer>,
	) {
		const next = updater(answersRef);
		answersRef = next;
		if (!isAnswersControlled) internalAnswers = next;
		// Svelte: `answers` is bindable; see setIndex.
		else controlledAnswers = next;
		onAnswersChange?.(next);
		return next;
	}

	const shape = useShape();
	const icons = useIcons();
	const ArrowRight = $derived(icons['arrow-right']);

	// The footer ← / → icons hint at the ArrowLeft/ArrowRight keys, which
	// mobile has no equivalent for, so render them desktop-only. (The inline
	// submit arrows on option rows stay — those are tap affordances, not
	// keyboard hints.) Svelte: ArrowLeftKey and ArrowRightKey are components
	// of their own (arrow-left-key.svelte, arrow-right-key.svelte).

	// Detect the platform so the Continue shortcut hint shows the right
	// modifier: ⌘ on macOS, ⌃ (Control) elsewhere. Computed in a lazy
	// initializer (guarded for SSR, where `navigator` doesn't exist) rather
	// than an effect — an effect resolves a frame late, so ⌘/⌃+Enter would
	// check ctrlKey on Macs for the first frames. The server can't know the
	// platform, so the ⌘/⌃ glyph alone may differ on hydration.
	const isMac = (() => {
		if (typeof navigator === 'undefined') return false;
		const nav = navigator as Navigator & {
			userAgentData?: { platform?: string };
		};
		const platform = nav.userAgentData?.platform || nav.platform || '';
		return /mac/i.test(platform);
	})();

	const reactId = $props.id();
	const total = $derived(questions.length);
	const safeIndex = $derived(Math.max(0, Math.min(index, Math.max(0, total - 1))));
	const question = $derived(questions[safeIndex]);
	const qId = $derived(question ? questionKey(question, safeIndex) : '');
	const currentAnswer = $derived(answers[qId]);

	const isMulti = $derived(!!question?.multiSelect);
	const isSkippable = $derived(question?.skippable !== false);
	const isFreeText = $derived(!!question?.freeText);
	// Multi-line is the default; single-line is opt-out via freeTextMultiline.
	const isFreeTextMultiline = $derived(question?.freeTextMultiline !== false);
	// freeText owns the whole answer area, so the inline Other row is
	// suppressed even if a caller sets both.
	const allowOther = $derived(!isFreeText && !!question?.allowOther);
	const selectedIds = $derived(currentAnswer?.selectedIds ?? []);
	const otherText = $derived(currentAnswer?.otherText ?? '');

	const options = $derived(question?.options ?? NO_OPTIONS);
	const otherIndex = $derived(allowOther ? options.length : -1);
	const rowCount = $derived(options.length + (allowOther ? 1 : 0));

	// ── Refs & fluid hover ───────────────────────────────────
	let rootRef = $state<HTMLDivElement | null>(null);
	const hasQuestion = $derived(!!question);
	$effect(() => {
		if (!hasQuestion) return;
		const el = rootRef;
		if (!el) return;
		mountedInstances.push(el);
		return () => {
			const i = mountedInstances.indexOf(el);
			if (i !== -1) mountedInstances.splice(i, 1);
		};
	});
	let rowsContainerRef = $state<HTMLDivElement | null>(null);
	// The Other field is a multi-line textarea — it auto-resizes to fit
	// wrapped content and lets users press Enter for a newline.
	let otherInputRef = $state<HTMLTextAreaElement | null>(null);
	const hover = useFluidHover(() => rowsContainerRef);

	// ── Other-row textarea auto-resize ──────────────────────────
	// The Other field is a textarea so users can write a multi-line answer.
	// Browsers don't auto-fit textarea height to content, so we set it
	// manually: reset to 0 (so the field can shrink when lines are deleted),
	// then expand to scrollHeight. Remeasure the fluid hover rows after — the
	// hover, selected and focus indicators absolutely-position against
	// itemRects, so they need fresh rects when the row's height changes.
	//
	// We also track whether the textarea is currently displaying more than
	// one line (either via explicit \n or text that wraps). Only then do
	// we switch the Other row to `topAlign`; in the 1-line state the row
	// stays `items-center` so a single line sits at the row's optical
	// centre, matching the surrounding option rows.
	// Reset the multi-line flag when the question changes so the new
	// question's first paint of an empty Other row doesn't inherit a
	// stale `true` from the previous question's multi-line draft (which
	// would briefly apply `items-start` + the -5px chip nudge on an
	// empty single-line row before the resize effect below corrects it).
	// Svelte: the flag carries the question it was measured for, so a new
	// question reads false without a reset during render.
	let otherMultiline = $state<{ qId: string; value: boolean }>({ qId: '', value: false });
	const isOtherMultiline = $derived(otherMultiline.qId === qId && otherMultiline.value);
	$effect(() => {
		void otherText;
		const id = qId;
		const el = otherInputRef;
		if (!el) return;
		el.style.height = '0px';
		el.style.height = `${el.scrollHeight}px`;
		// Threshold against the textarea's *measured* line-height, not a
		// hard-coded 22px — so the flag stays correct at high browser
		// font-size / zoom settings where line-height grows past 22 even
		// for a single line. 1.5× line-height is a generous fudge below
		// a true second wrapped line (2× line-height) but well above any
		// single-line rounding artefact.
		const lineHeight = parseFloat(window.getComputedStyle(el).lineHeight) || 18;
		otherMultiline = { qId: id, value: el.scrollHeight > lineHeight * 1.5 };
	});

	// ── freeText auto-focus ─────────────────────────────────────
	// A freeText question is a single open-ended field, so drop the caret
	// straight into it when the question appears — the user can start typing
	// without a click. Re-runs on qId so each freeText step in a flow gets
	// focused as it slides in. Svelte: and on the field itself, which mounts
	// with the question.
	$effect(() => {
		void qId;
		if (!isFreeText) return;
		// preventScroll so mounting the card (or advancing to the next freeText
		// step) drops the caret in without yanking the viewport to the field.
		otherInputRef?.focus({ preventScroll: true });
	});

	// ── Animated height ──────────────────────────────────────────
	// Track the natural height of the Q/A content and animate the wrapper's
	// REAL height to it. Animating the actual height (not a layout transform)
	// means the card border and the footer below reflow frame-by-frame, so the
	// height morph and the footer move together. A ResizeObserver keeps the
	// target in sync across question swaps, shape changes, and text wrapping.
	let contentMeasureRef = $state<HTMLDivElement | null>(null);
	let contentHeight = $state<number | 'auto'>('auto');
	$effect(() => {
		const el = contentMeasureRef;
		if (!el) return;
		const update = () => (contentHeight = el.offsetHeight);
		update();
		const ro = new ResizeObserver(update);
		ro.observe(el);
		return () => ro.disconnect();
	});

	let focusedIndex = $state<number | null>(null);
	// Validation message for the current freeText question (null = valid).
	let freeTextError = $state<string | null>(null);

	// Reset transient state when question changes, during render so the
	// new question never commits with the last one's highlight or error.
	// Svelte: in a pre-effect, which runs before the DOM is updated.
	let transientIndex = untrack(() => safeIndex);
	$effect.pre(() => {
		const current = safeIndex;
		if (transientIndex === current) return;
		transientIndex = current;
		untrack(() => {
			hover.setActiveIndex(null);
			focusedIndex = null;
			freeTextError = null;
		});
	});

	// ── Keyboard focus restoration across question changes ───────
	// The question content remounts on qId, which destroys the focused row and
	// drops focus to <body>. If we navigated *from within* the rows (i.e. the
	// user was driving with the keyboard), refocus the new question's first row
	// so focus-within is kept and arrows keep routing here instead of falling
	// through to page-level navigation.
	let restoreFocusRef = false;
	function markFocusRestore() {
		// Only restore when the user was keyboard-driving. A mouse click also
		// parks focus on the clicked row (Row's onMouseDown redirect), and the
		// browser reports that script focus as :focus-visible — so we can't ask
		// the DOM. focusedIndex is the component's own modality signal: it's
		// non-null only when the morphing ring is showing, i.e. focus genuinely
		// came from the keyboard. Restoring after a click would keyboard-focus
		// the next question's first row and leave the ring stuck on screen.
		if (rowsContainerRef?.contains(document.activeElement) && focusedIndex !== null) {
			restoreFocusRef = true;
		}
	}
	$effect(() => {
		void safeIndex;
		if (!restoreFocusRef) return;
		restoreFocusRef = false;
		// Svelte: queried from the root, which outlives the question; the rows
		// container's binding may not have caught up with the remount yet.
		const firstRow = untrack(() => rootRef)?.querySelector(
			'[data-fluid-hover-index="0"]',
		) as HTMLElement | null;
		firstRow?.focus();
	});

	// ── Answer actions ───────────────────────────────────────────
	function goNext(snapshot: Record<string, AskUserAnswer>) {
		if (safeIndex >= total - 1) {
			onComplete?.(snapshot);
		} else {
			markFocusRestore();
			setIndex(safeIndex + 1);
		}
	}

	function handleSingleSelect(optId: string) {
		if (!question) return;
		// Read through answersRef — the same source writeAnswers mutates — so
		// a write earlier in the same tick is never missed the way a stale
		// render-scope `answers` capture could be.
		const id = qId;
		const text = answersRef[id]?.otherText;
		const snapshot = writeAnswers((prev) => ({
			...prev,
			[id]: {
				questionId: id,
				selectedIds: [optId],
				otherText: text || undefined,
				skipped: false,
			},
		}));
		goNext(snapshot);
	}

	function handleMultiToggle(optId: string) {
		if (!question) return;
		const id = qId;
		writeAnswers((prev) => {
			const existing = prev[id];
			const set = new Set(existing?.selectedIds ?? []);
			if (set.has(optId)) set.delete(optId);
			else set.add(optId);
			return {
				...prev,
				[id]: {
					questionId: id,
					selectedIds: Array.from(set),
					otherText: existing?.otherText,
					skipped: false,
				},
			};
		});
	}

	// Base UI Checkbox.Group reports value changes coming from its (hidden)
	// per-row checkbox primitives. Row clicks go through handleMultiToggle
	// directly, so in practice this only fires if a hidden control is toggled
	// by other means — mirror it into the answer so the two never disagree.
	function handleGroupValueChange(vals: string[]) {
		if (!question) return;
		const id = qId;
		writeAnswers((prev) => ({
			...prev,
			[id]: {
				questionId: id,
				selectedIds: vals,
				otherText: prev[id]?.otherText,
				skipped: false,
			},
		}));
	}

	function handleOtherChange(text: string) {
		if (!question) return;
		// Editing clears a standing validation error — the user is fixing it.
		freeTextError = null;
		const id = qId;
		writeAnswers((prev) => ({
			...prev,
			[id]: {
				questionId: id,
				selectedIds: prev[id]?.selectedIds ?? [],
				otherText: text,
				skipped: false,
			},
		}));
	}

	function handleOtherSubmit() {
		if (!question) return;
		// answersRef (not render-scope `answers`) keeps this read consistent
		// with writeAnswers below — see handleSingleSelect.
		const id = qId;
		const text = (answersRef[id]?.otherText ?? '').trim();
		if (!text) return;
		// freeText questions may validate on submit; a returned message blocks
		// navigation and surfaces in the footer.
		if (question.freeText && question.freeTextValidate) {
			const message = question.freeTextValidate(text);
			if (message) {
				freeTextError = message;
				return;
			}
		}
		freeTextError = null;
		const snapshot = writeAnswers((prev) => ({
			...prev,
			[id]: {
				questionId: id,
				selectedIds: prev[id]?.selectedIds ?? [],
				otherText: text,
				skipped: false,
			},
		}));
		goNext(snapshot);
	}

	function handleSkip() {
		if (!question) return;
		const id = qId;
		const at = safeIndex;
		const snapshot = writeAnswers((prev) => ({
			...prev,
			[id]: {
				questionId: id,
				selectedIds: prev[id]?.selectedIds ?? [],
				otherText: prev[id]?.otherText,
				skipped: true,
			},
		}));
		onSkip?.(id, at);
		goNext(snapshot);
	}

	function handleMultiNext() {
		goNext(answers);
	}

	function handleBack() {
		if (safeIndex > 0) {
			markFocusRestore();
			setIndex(safeIndex - 1);
		}
	}

	// ── Keyboard shortcuts: 1-9 ──────────────────────────────────
	// Svelte: the handler reads the current question when it runs, so it
	// subscribes once per mounted question instead of on every change.
	$effect(() => {
		if (!hasQuestion) return;
		const handler = (e: KeyboardEvent) => {
			if (e.metaKey || e.ctrlKey || e.altKey) return;
			const target = e.target as HTMLElement | null;
			if (!target) return;
			const tag = target.tagName;
			if (tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable) return;
			// Only one mounted instance may answer this keypress (see
			// mountedInstances): the one containing focus, or the most recently
			// mounted one when focus sits outside every instance.
			const root = rootRef;
			if (!root) return;
			if (!root.contains(target)) {
				if (mountedInstances.some((el) => el !== root && el.contains(target))) return;
				// A focused element that WRAPS instances (a docs preview frame
				// holding keyboard scope — see click-to-focus) narrows the pick to
				// the instances inside it; focus on <body> wraps them all, which
				// degenerates to the original most-recently-mounted rule.
				const wrapped = mountedInstances.filter((el) => target.contains(el));
				const pool = wrapped.length > 0 ? wrapped : mountedInstances;
				if (pool[pool.length - 1] !== root) return;
			}
			const code = e.key;
			if (code < '1' || code > '9') return;
			const idx = parseInt(code, 10) - 1;
			if (idx >= 0 && idx < options.length) {
				e.preventDefault();
				const oid = optionKey(options[idx], idx);
				if (isMulti) handleMultiToggle(oid);
				else handleSingleSelect(oid);
			} else if (idx === options.length && allowOther) {
				e.preventDefault();
				otherInputRef?.focus();
			}
		};
		document.addEventListener('keydown', handler);
		return () => document.removeEventListener('keydown', handler);
	});

	// ── Keyboard navigation ──────────────────────────────────────
	// Up/Down move the highlight between rows using the SAME indicator as
	// mouse hover (activeIndex → bg-hover), so keyboard and pointer focus look
	// identical. Left = Back, Right = Skip. We stopPropagation on the arrows we
	// handle so the doc page's ←/→ page-change nav (a window listener) doesn't
	// also fire — important for multi-select, whose container is role="group"
	// (not "radiogroup") and so isn't auto-skipped by that handler.
	function focusRow(idx: number) {
		const el = rowsContainerRef?.querySelector(
			`[data-fluid-hover-index="${idx}"]`,
		) as HTMLElement | null;
		el?.focus();
	}

	function moveActive(next: number) {
		hover.setActiveIndex(next);
		// The Other row is a text field — focus the input directly so typing
		// works; everything else focuses the row for Enter/Space selection.
		if (allowOther && next === otherIndex) otherInputRef?.focus();
		else focusRow(next);
	}

	function handleNavKey(e: KeyboardEvent) {
		const target = e.target as HTMLElement;
		const isTextInput =
			target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable;

		// Inside the Other text field, ←/→ and Home/End move the caret natively.
		// ↑/↓ are dual-purpose in the textarea: when the caret has more lines
		// to move to in that direction (there's a \n before/after it), let the
		// browser handle native caret movement; only steal the keystroke to
		// navigate to an adjacent option row when the caret is already at the
		// first / last line — otherwise the user can't edit a multi-line draft
		// without focus jumping out of the field.
		if (isTextInput && e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
		if (
			isTextInput &&
			(e.key === 'ArrowUp' || e.key === 'ArrowDown') &&
			target.tagName === 'TEXTAREA'
		) {
			// Position-bounds check — works for BOTH explicit `\n` AND visual
			// line wraps. Only steal the key when the caret has nowhere left
			// to go inside the textarea: ArrowUp at the very start, or
			// ArrowDown at the very end. Anywhere else, let the textarea
			// handle native caret movement (line-by-line up/down, including
			// through wrapped lines without `\n`).
			const ta = target as HTMLTextAreaElement;
			if (e.key === 'ArrowUp' && ta.selectionStart > 0) return;
			if (e.key === 'ArrowDown' && ta.selectionEnd < ta.value.length) return;
		}

		// Our keydown handler and Base UI's RadioGroup composite are merged onto
		// the SAME rows container (via the primitive's render prop), and the
		// composite's roving focus targets the hidden sr-only radios. Base UI
		// runs our (external) handler first and skips its own when we call
		// preventBaseUIHandler — without it, every arrow press would land focus
		// on an invisible control right after we move it to the next row.
		const preventBaseUI = (e as unknown as { preventBaseUIHandler?: () => void })
			.preventBaseUIHandler;

		if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
			e.preventDefault();
			e.stopPropagation();
			preventBaseUI?.();
			if (e.key === 'ArrowLeft') {
				if (safeIndex > 0) handleBack();
			} else if (isSkippable && total > 1) {
				handleSkip();
			}
			return;
		}

		if (rowCount === 0) return;
		if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Home' || e.key === 'End') {
			e.preventDefault();
			e.stopPropagation();
			preventBaseUI?.();
			let next: number;
			if (e.key === 'Home') next = 0;
			else if (e.key === 'End') next = rowCount - 1;
			else {
				// When focus is in the Other field, treat it as the Other row.
				const base = isTextInput ? otherIndex : (hover.activeIndex ?? -1);
				next = e.key === 'ArrowDown' ? base + 1 : base - 1;
				next = (next + rowCount) % rowCount;
			}
			moveActive(next);
		}
	}

	// Cmd+Enter (macOS) / Ctrl+Enter (Windows/Linux) commits a multi-select
	// question, mirroring the Continue button. Handled at the root so it works
	// wherever focus sits inside the card, and scoped to this instance because
	// the event has to bubble up from a focused descendant (no global listener,
	// so stacked demos don't all fire at once).
	function handleRootKey(e: KeyboardEvent) {
		if (e.key !== 'Enter') return;
		const mod = isMac ? e.metaKey : e.ctrlKey;
		// ⌘/⌃+Enter commits multi-select and freeText alike — both use the
		// bottom submit button rather than an inline arrow.
		if (!mod || !(isMulti || isFreeText)) return;
		e.preventDefault(); // keep a focused button/row from also activating
		if (isFreeText) {
			if (otherText.trim().length > 0) handleOtherSubmit();
			return;
		}
		const hasAnswer = selectedIds.length > 0 || otherText.trim().length > 0;
		if (hasAnswer) handleMultiNext();
	}

	// ── Selected-row grouping (merges contiguous selections) ─────
	// Mirrors the CheckboxGroup pattern: contiguous selected indices
	// collapse into a single rounded background block; stable IDs let
	// Motion morph block size/position when neighbours toggle.
	// The Other row gets its own input-field-style indicator (see below) and
	// is intentionally excluded here so it doesn't merge into a contiguous
	// bg-accent block with adjacent selected options.
	// Include the Other row in selectedIndices when it has text. This lets
	// it merge into the same morphing bg block as adjacent selected options
	// (instead of looking like a disconnected input field next to them).
	const selectedIndices = $derived.by(() => {
		// A local set, built and read once per derivation; nothing subscribes to it.
		// eslint-disable-next-line svelte/prefer-svelte-reactivity
		const set = new Set<number>();
		options.forEach((opt, i) => {
			if (selectedIds.includes(optionKey(opt, i))) set.add(i);
		});
		if (allowOther && otherText.length > 0) set.add(otherIndex);
		return set;
	});

	// Stable run IDs so a growing/shrinking run animates instead of
	// exit+re-enter when neighbours flip.
	const selectedGroups = useSelectionRuns(() => [...selectedIndices]);

	// Selected backgrounds, with the merge/split boundary animation when one
	// unselected row bridges or splits two selected runs. Selected backgrounds
	// use shape.bg, so corners animate around its radius.
	const blocks = useMergeSplitBlocks(
		selectedGroups,
		() => hover.itemRects,
		() => shape.bgRadius,
	);

	// ── Layout calculations for hover/focus indicators ───────────
	// focusedIndex comes from the rows container's onFocus (see rowsContent),
	// set only when the focused row matches :focus-visible — so the blue
	// morphing ring tracks keyboard focus across option rows. It is
	// intentionally suppressed for the Other field: that row has its own
	// input-field treatment (the "type here" hint when empty, the merged
	// selected bg once it has text), so the ring is redundant there and reads
	// as noise while typing. focusedIndex is still tracked for the hint and
	// submit-arrow visibility — we just don't draw a ring around it.
	const focusRect = $derived(
		focusedIndex !== null && !(allowOther && focusedIndex === otherIndex)
			? (hover.itemRects[focusedIndex] ?? null)
			: null,
	);

	// Other-row input hint — shown only when the Other input is focused and
	// still empty (see the overlay in rowsContent).
	const otherHintRect = $derived.by(() => {
		if (!allowOther) return null;
		const otherRect = hover.itemRects[otherIndex];
		const isEmptyFocused = focusedIndex === otherIndex && otherText.length === 0;
		if (!otherRect || !isEmptyFocused) return null;
		return otherRect;
	});

	const showBack = $derived(total > 1 && safeIndex > 0);
	const showSkip = $derived(total > 1 && isSkippable);
	// freeText commits through the same bottom submit button as multi-select.
	const showSubmit = $derived(isMulti || isFreeText);
	const showFooter = $derived(showBack || showSkip || showSubmit);

	// ── Roving tabindex ──────────────────────────────────────────
	// One tab stop for the whole group, single- AND multi-select alike: the
	// first selected row, or — when the question is unanswered — the first
	// row, so the group stays keyboard-reachable (the hasSelection-style
	// fallback from registry/base). Arrows handle row-to-row movement; Tab
	// moves on past the group. The Other row never takes the stop — its
	// textarea is natively focusable on its own.
	const firstSelectedRow = $derived(
		options.findIndex((opt, i) => selectedIds.includes(optionKey(opt, i))),
	);

	// The footer clusters: AnimatePresence initial={false}, so buttons present
	// when the footer mounts don't play their entrance.
	const backPresence = presenceGroup();
	const actionsPresence = presenceGroup();

	const footerButtonMotion = {
		animate: { opacity: 1, scale: 1 },
		transition: {
			...spring.fast,
			opacity: { duration: 0.1 },
		},
	};
	const footerButtonExit = {
		exit: { opacity: 0, scale: 0.85 },
		transition: footerButtonMotion.transition,
		pop: true,
	};

	function handleRowsFocusIn(e: FocusEvent) {
		// Track focus at the container (React's onFocus is focusin, so row
		// and Other-textarea focus both bubble here). activeIndex mirrors
		// the hover highlight onto the focused row; focusedIndex feeds the
		// morphing blue ring, gated to keyboard focus via :focus-visible —
		// mouse clicks focus rows without drawing the ring.
		const indexAttr = (e.target as HTMLElement)
			.closest('[data-fluid-hover-index]')
			?.getAttribute('data-fluid-hover-index');
		if (indexAttr != null) {
			const idx = Number(indexAttr);
			hover.setActiveIndex(idx);
			focusedIndex =
				!pointerFocusRedirect.current && (e.target as HTMLElement).matches(':focus-visible')
					? idx
					: null;
		}
	}

	function handleRowsFocusOut(e: FocusEvent) {
		// Only clear when focus leaves the whole group — row-to-row moves
		// keep the indicators mounted so they morph instead of exiting and
		// re-entering.
		if (rowsContainerRef?.contains(e.relatedTarget as Node)) return;
		focusedIndex = null;
		hover.setActiveIndex(null);
	}
	const errorMotion = (): MotionProps => ({
		initial: { opacity: 0, y: -2 },
		animate: { opacity: 1, y: 0 },
		transition: {
			...spring.fast,
			opacity: { duration: 0.12 },
		},
	});
	const heightMotion = (): MotionProps => ({
		animate: { height: contentHeight },
		initial: false,
		transition: spring.slow,
	});
	const backMotion = (): MotionProps => ({
		...footerButtonMotion,
		initial: backPresence.initial({ opacity: 0, scale: 0.85 }),
	});
	const skipMotion = (): MotionProps => ({
		...footerButtonMotion,
		initial: actionsPresence.initial({ opacity: 0, scale: 0.85 }),
	});
	const submitMotion = (): MotionProps => ({
		...footerButtonMotion,
		initial: actionsPresence.initial({ opacity: 0, scale: 0.85 }),
	});
</script>

<!-- ── Option rows ──────────────────────────────────────────────
     The rows container is handed to a Base UI group primitive via `render`
     (Radio.Group for single-select, Checkbox.Group for multi-select — see
     the markup below), so group semantics and selection plumbing come from
     Base UI while the rows keep their custom fluid-hover treatment.
     Each option Row hosts a hidden sr-only Radio/Checkbox primitive; the
     visible wrapper carries role/aria-checked. CAUTION: every keyboard-nav
     query in here is scoped to [data-fluid-hover-index] — a bare
     [role="radio"] / [role="checkbox"] selector would ALSO match the hidden
     primitive inside each row (two hits per row) and land arrow-key focus
     on invisible controls.
     Svelte: the primitive's props arrive as the snippet's argument and are
     merged under the container's own, which win, as Base UI merges a render
     element's props; our handlers run first. -->
{#snippet rowsContent(primitiveProps: Record<string, unknown>)}
	{@const { children: _primitiveChildren, ...groupProps } = primitiveProps}
	<div
		{...mergeProps(groupProps, {
			role: isMulti ? 'group' : 'radiogroup',
			'aria-labelledby': `${reactId}-${qId}-title`,
			onmouseenter: hover.handlers.onmouseenter,
			onmousemove: hover.handlers.onmousemove,
			onmouseleave: hover.handlers.onmouseleave,
			onclick: hover.handlers.onclick,
			onfocusin: handleRowsFocusIn,
			onfocusout: handleRowsFocusOut,
			onkeydown: handleNavKey,
			class: 'relative flex flex-col gap-0.5 -mx-3',
		}) as HTMLAttributes<HTMLDivElement>}
		bind:this={rowsContainerRef}
	>
		<!-- Other-row input hint — shown only when the Other input is
		     focused and still empty, to signal "type here". As soon as
		     text exists, the row joins selectedIndices and inherits the
		     selected merged bg, so it visually integrates with adjacent
		     selected options instead of looking like a standalone field. -->
		{#if otherHintRect}
			<div
				aria-hidden="true"
				class={cn('absolute pointer-events-none bg-card ring-1 ring-inset ring-border', shape.bg)}
				{@attach motion(() =>
					// A leaving overlay keeps its last target.
					!otherHintRect
						? {}
						: {
								initial: {
									opacity: 0,
									top: otherHintRect.top,
									left: otherHintRect.left,
									width: otherHintRect.width,
									height: otherHintRect.height,
								},
								animate: {
									opacity: 1,
									top: otherHintRect.top,
									left: otherHintRect.left,
									width: otherHintRect.width,
									height: otherHintRect.height,
								},
								transition: {
									...spring.fast,
									opacity: { duration: 0.08 },
								},
							},
				)}
				out:presence={{ exit: { opacity: 0, transition: spring.fast.exit } }}
			></div>
		{/if}

		<!-- Single morphing hover indicator (rendered below selected bg
		     so a hovered+selected row still reads as clearly selected) -->
		<FluidHoverHighlight {hover} class={shape.bg} />

		<!-- Selected-row backgrounds (merged for contiguous selections).
		     A run is normally one block; mid merge/split it is drawn as two
		     abutting halves — see useMergeSplitBlocks. Uses bg-active
		     (overlay-aware) and renders ABOVE the hover indicator so the
		     selected state stays readable when mousing over a row. Corners
		     are driven numerically (around shape.bg's radius) so a single
		     selected row matches its hover. -->
		<SelectionBackgrounds blocks={blocks()} />

		<!-- Single morphing focus ring — fed by the container onFocus above,
		     so keyboard focus on any option row draws it. -->
		{#if focusRect}
			<div
				aria-hidden="true"
				class={cn(
					'absolute pointer-events-none border border-[color:var(--focus-ring,#6B97FF)] z-20',
					shape.focusRing,
				)}
				{@attach motion(() =>
					// A leaving overlay keeps its last target.
					!focusRect
						? {}
						: {
								initial: {
									opacity: 0,
									top: focusRect.top - 2,
									left: focusRect.left - 2,
									width: focusRect.width + 4,
									height: focusRect.height + 4,
								},
								animate: {
									opacity: 1,
									top: focusRect.top - 2,
									left: focusRect.left - 2,
									width: focusRect.width + 4,
									height: focusRect.height + 4,
								},
								transition: {
									...spring.fast,
									opacity: { duration: 0.08 },
								},
							},
				)}
				out:presence={{ exit: { opacity: 0, transition: spring.fast.exit } }}
			></div>
		{/if}

		{#each options as opt, i (optionKey(opt, i))}
			{@const oid = optionKey(opt, i)}
			{@const isSelected = selectedIds.includes(oid)}
			{@const isHover = hover.activeIndex === i}
			{@const showArrow = !isMulti && isHover}
			<Row
				index={i}
				registerItem={hover.registerItem}
				role={isMulti ? 'checkbox' : 'radio'}
				{isSelected}
				tabIndex={i === firstSelectedRow || (firstSelectedRow === -1 && i === 0) ? 0 : -1}
				onClick={() => (isMulti ? handleMultiToggle(oid) : handleSingleSelect(oid))}
				onKeyDown={(e) => {
					// Let ⌘/Ctrl+Enter fall through to the root handler
					// (Continue) instead of toggling the focused row.
					if ((e.key === ' ' || e.key === 'Enter') && !e.metaKey && !e.ctrlKey) {
						e.preventDefault();
						if (isMulti) handleMultiToggle(oid);
						else handleSingleSelect(oid);
					}
				}}
				{shape}
				aria-checked={isSelected}
				chipContent={i + 1}
				chipFilled={isSelected}
				{isMulti}
				{showArrow}
				bodyLayout={question.layout === 'stacked' ? 'stacked' : 'inline'}
				topAlign={question.layout === 'stacked'}
				chipPosition={question.chipPosition ?? 'right'}
			>
				{#snippet arrowIcon()}
					<ArrowRight size={14} strokeWidth={2} class="h-3.5 w-3.5" />
				{/snippet}
				<!-- Hidden Base UI primitive (sr-only): carries the group's
				     selection plumbing while the visible row wrapper handles
				     all interaction and styling. aria-hidden + tabIndex -1 keep
				     it out of the a11y tree and the tab order — the row itself
				     is the radio/checkbox as far as AT is concerned. -->
				{#snippet hiddenControl()}
					{#if isMulti}
						<CheckboxPrimitive.Root name={oid} class="sr-only" tabindex={-1} aria-hidden="true" />
					{:else}
						<RadioPrimitive.Root value={oid} class="sr-only" tabindex={-1} aria-hidden="true" />
					{/if}
				{/snippet}
				{#if question.layout === 'stacked'}
					<span class="inline-grid">
						<span
							class="col-start-1 row-start-1 invisible"
							style:font-variation-settings={fontWeights.semibold}
							aria-hidden="true"
						>
							{opt.title}
						</span>
						<span
							class="col-start-1 row-start-1 text-foreground transition-[color,font-variation-settings] duration-80"
							style:font-variation-settings={isSelected ? fontWeights.semibold : fontWeights.normal}
						>
							{opt.title}
						</span>
					</span>
					{#if opt.description}
						<span
							class={cn(
								typeClass('caption', compact ? 'compact' : 'default'),
								'text-muted-foreground',
							)}
						>
							{opt.description}
						</span>
					{/if}
				{:else}
					<span>
						<span class="inline-grid">
							<span
								class="col-start-1 row-start-1 invisible"
								style:font-variation-settings={fontWeights.semibold}
								aria-hidden="true"
							>
								{opt.title}
							</span>
							<span
								class="col-start-1 row-start-1 text-foreground transition-[color,font-variation-settings] duration-80"
								style:font-variation-settings={isSelected
									? fontWeights.semibold
									: fontWeights.normal}
							>
								{opt.title}
							</span>
						</span>
						{#if opt.description}
							{' '}<span class="text-muted-foreground">{opt.description}</span>
						{/if}
					</span>
				{/if}
			</Row>
		{/each}

		{#if allowOther}
			<Row
				index={otherIndex}
				registerItem={hover.registerItem}
				role={null}
				isSelected={otherText.length > 0}
				tabIndex={-1}
				onClick={() => otherInputRef?.focus()}
				{shape}
				chipContent={otherIndex + 1}
				chipFilled={otherText.length > 0}
				{isMulti}
				topAlign={isOtherMultiline}
				chipPosition={question.chipPosition ?? 'right'}
				ariaLabel={question.otherPlaceholder ?? 'Describe in your own words'}
				showArrow={!isMulti &&
					(focusedIndex === otherIndex || hover.activeIndex === otherIndex) &&
					otherText.trim().length > 0}
				onArrowClick={!isMulti && otherText.trim().length > 0 ? handleOtherSubmit : undefined}
			>
				{#snippet arrowIcon()}
					<ArrowRight
						size={compact ? 12 : 14}
						strokeWidth={2}
						class={compact ? 'h-3 w-3' : 'h-3.5 w-3.5'}
					/>
				{/snippet}
				<!-- Other body is a textarea that may grow past one line;
				     only switch to top-aligned when it actually wraps, so
				     the 1-line empty / single-line state stays visually
				     centred like the surrounding option rows. -->
				<span class="inline-grid w-full">
					<textarea
						bind:this={otherInputRef}
						rows={1}
						value={otherText}
						placeholder={question.otherPlaceholder ?? 'Describe in your own words…'}
						aria-label={question.otherPlaceholder ?? 'Describe in your own words'}
						oninput={(e) => handleOtherChange(e.currentTarget.value)}
						onkeydown={(e) => {
							// Standard chat pattern: plain Enter submits,
							// Shift+Enter inserts a newline. Works for both
							// desktop and mobile soft keyboards (where ⌘/⌃
							// isn't reachable). In multi-select we leave plain
							// Enter to the textarea (newline) and let the
							// root handler catch ⌘/⌃+Enter for Continue —
							// multi-select has its own Continue button as the
							// primary submit affordance.
							if (e.key !== 'Enter') return;
							if (e.shiftKey) return; // Shift+Enter = newline
							if (!isMulti) {
								e.preventDefault();
								handleOtherSubmit();
							}
						}}
						onclick={(e) => e.stopPropagation()}
						class={cn(
							// Reset every textarea default that would otherwise
							// make the field taller/boxier than the single-line
							// input it replaces — no border, no padding, no
							// resize handle, no scrollbars (height is JS-driven,
							// see the auto-resize effect above).
							'col-start-1 row-start-1 block w-full bg-transparent border-0 p-0 m-0 outline-none resize-none overflow-hidden text-foreground placeholder:text-muted-foreground',
							sizeClasses.field,
							// Touch screens get 16px text, which overhangs the compact
							// 18px line by about 0.7px. 1px of padding holds it, so the
							// auto-resize's scrollHeight doesn't round up a pixel, and
							// the -1px margins keep the row's height.
							'pointer-coarse:py-px pointer-coarse:-my-px',
						)}
						style:font-variation-settings={fontWeights.normal}></textarea>
				</span>
			</Row>
		{/if}
	</div>
{/snippet}

{#snippet freeTextField(controlProps: Record<string, unknown>)}
	<textarea
		{...mergeProps(controlProps, {
			rows: 1,
			placeholder: question?.freeTextPlaceholder ?? 'Type your answer…',
			'aria-labelledby': `${reactId}-${qId}-title`,
			onkeydown: (e: KeyboardEvent) => {
				// Multi-line: plain Enter is a newline; ⌘/⌃+Enter
				// submits (caught by the root handler). Single-line:
				// plain Enter submits like an input, so a newline is
				// never inserted.
				if (e.key !== 'Enter') return;
				if (e.shiftKey || e.metaKey || e.ctrlKey) return;
				if (!isFreeTextMultiline) {
					e.preventDefault();
					handleOtherSubmit();
				}
			},
			class: cn(
				'block w-full bg-transparent border-0 p-0 m-0 outline-none resize-none overflow-hidden text-foreground placeholder:text-muted-foreground',
				sizeClasses.field,
				// Same touch padding as the Other row's textarea.
				'pointer-coarse:py-px pointer-coarse:-my-px',
			),
		}) as HTMLTextareaAttributes}
		bind:this={otherInputRef}
		style:font-variation-settings={fontWeights.normal}></textarea>
{/snippet}

{#snippet errorText(errorProps: Record<string, unknown>)}
	{@const errorStyle = motionStyle(errorMotion, () => errorProps.style as string | undefined)}
	<p
		{...errorProps as HTMLAttributes<HTMLParagraphElement>}
		role="alert"
		class="min-w-0 px-2 sm:px-3 text-left text-[length:var(--fs-caption,12px)] leading-[var(--lh-caption,16px)] text-destructive"
		style={errorStyle}
		{@attach inlineStyle(() => errorProps.style as string | undefined)}
		{@attach motion(errorMotion)}
	>
		{@render (errorProps.children as import('svelte').Snippet | undefined)?.()}
	</p>
{/snippet}

{#snippet root()}
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div
		bind:this={
			() => rootRef,
			(node) => {
				rootRef = node;
				ref = node;
			}
		}
		class={cn(
			// overflow-hidden crops the footer buttons to the card's rounded
			// bounds, so a button animating out (e.g. Continue on exit) is
			// clipped at the edge instead of visibly flying outside the card.
			'relative w-full max-w-[520px] overflow-hidden bg-card border border-border',
			shape.container,
			className,
		)}
		{...rest}
		onkeydown={(e) => {
			rest.onkeydown?.(e);
			handleRootKey(e);
		}}
	>
		<!-- Header — static top, fixed across questions; only the number
		     changes. Lives outside the morphing region so it never shifts. -->
		<div
			class={cn(
				'flex items-center text-muted-foreground',
				// The card's outer padding drops a notch at compact. px-3.5 is the
				// floor: the option rows bleed by -mx-3, so anything tighter puts
				// their hover background flush against the card edge.
				compact
					? 'px-3.5 sm:px-4 pt-2.5 sm:pt-3 pb-1.5 text-[length:var(--fs-caption-compact,11px)] leading-[var(--lh-caption-compact,14px)]'
					: 'px-4 sm:px-5 pt-3.5 sm:pt-4 pb-2 text-[length:var(--fs-caption,12px)] leading-[var(--lh-caption,16px)]',
			)}
		>
			<span>
				Question {safeIndex + 1} of {total}
			</span>
		</div>

		<!-- Field context for freeText validation — one Base UI Field spans
		     both the textarea (Field.Control, in the morphing region) and the
		     footer error (Field.Error), which is how the two get auto-wired:
		     the error's generated id lands in the textarea's aria-describedby,
		     and `invalid` drives its aria-invalid. Validation itself stays
		     submit-time in handleOtherSubmit (freeTextValidate runs on
		     ⌘/⌃+Enter or the submit button and blocks navigation), so the
		     Field is driven declaratively via `invalid`. display: contents
		     keeps this wrapper out of layout, and it renders for every
		     question mode so the card's DOM shape stays stable across
		     question types. -->
		<Field.Root invalid={freeTextError !== null} class="contents">
			<!-- Morphing Q/A region — its REAL height animates to the measured
			     natural height of the content below, so the card border and the
			     footer reflow in lockstep with the spring. overflow-hidden clips
			     the instantly-swapped content, revealing it as the height opens.
			     Header and footer sit outside, so neither is clipped or yanked. -->
			<div style={motionStyle(heightMotion)} {@attach motion(heightMotion)} class="overflow-hidden">
				<div
					bind:this={contentMeasureRef}
					class={cn(
						compact ? 'px-3.5 sm:px-4' : 'px-4 sm:px-5',
						showFooter ? 'pb-1' : compact ? 'pb-2 sm:pb-2.5' : 'pb-2.5 sm:pb-3',
					)}
				>
					{#key qId}
						<div class="flex flex-col gap-2">
							<!-- Question title -->
							<h3
								id={`${reactId}-${qId}-title`}
								class="text-[length:var(--fs-title,16px)] leading-[var(--lh-title,22px)] text-foreground"
								style:font-variation-settings={fontWeights.semibold}
							>
								{question.title}
							</h3>

							<!-- freeText: a single open-ended textarea is the whole answer —
							     no option rows, no chips. It auto-focuses (see the freeText
							     effect) and commits via ⌘/⌃+Enter or the bottom submit
							     button. The field auto-resizes via the shared resize effect
							     (otherInputRef), and its value is stored in `otherText`. -->
							{#if isFreeText}
								<!-- The min-height lives on the CONTAINER, not the textarea: the
								     shared auto-resize effect drives the textarea's `height`
								     explicitly (1 line → grows as it wraps), so a min-height on
								     the field itself fights that and mis-measures. The box gives
								     the field a few lines of presence at rest; clicking anywhere
								     in it focuses the caret. -->
								<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
								<div
									onclick={() => otherInputRef?.focus()}
									class={cn(
										// Negative margin + the px token mirrors the option rows /
										// "Something else" field: the box bleeds each side by the
										// same amount the rows pad (so its fill spans the same
										// width as the hover/selected backgrounds) while the text
										// starts at the content edge, aligned with the option
										// titles and the question heading.
										'relative mt-1 cursor-text transition-colors',
										compact ? '-mx-2.5 py-2' : '-mx-3 py-2.5',
										sizeClasses.px,
										// Resting height: a few lines for multi-line, one row for
										// single-line. The textarea still auto-resizes above this
										// floor as content wraps.
										isFreeTextMultiline ? 'min-h-[76px]' : compact ? 'min-h-8' : 'min-h-10',
										shape.bg,
										// Mirror the "Something else" field instead of a blue focus
										// ring. Empty + at rest: no border, fully quiet. Hover
										// lightens with bg-hover; focus shows the bg-card + border
										// hint. Once it has text it fills with the same bg-active
										// overlay the selected option rows use (focus-within comes
										// after hover in the cascade, so focusing wins over hovering).
										otherText.length > 0
											? 'bg-active'
											: 'hover:bg-hover focus-within:bg-card focus-within:ring-1 focus-within:ring-inset focus-within:ring-border',
									)}
								>
									<!-- Base UI Field.Control wires the textarea into the Field:
									     the footer Field.Error's generated id lands in this
									     element's aria-describedby, and Field.Root's `invalid`
									     drives aria-invalid — the association the previous bare
									     <textarea> + <p role="alert"> pairing never made. Value
									     flows through onValueChange into the same
									     handleOtherChange path; all visual props live on the
									     rendered textarea. -->
									<Field.Control
										value={otherText}
										onValueChange={(value) => handleOtherChange(String(value ?? ''))}
										render={freeTextField}
									/>
								</div>
							{:else if isMulti}
								<!-- Multi-select: Base UI Checkbox.Group supplies group state to
								     the hidden per-row checkbox primitives, rendered onto the
								     rows container itself (see rowsContent above) so the DOM
								     stays one flat container the absolute overlays can measure. -->
								<CheckboxGroupPrimitive
									value={selectedIds}
									onValueChange={handleGroupValueChange}
									render={rowsContent}
								/>
							{:else}
								<!-- Single-select: Base UI Radio.Group, same render-onto-the-
								     container trick. `null` (not undefined) when unanswered keeps
								     the group controlled from the first render. onValueChange
								     routes hidden-primitive selection through the same
								     handleSingleSelect path as row clicks — the two never
								     double-fire, since clicking a row doesn't click its sr-only
								     child. -->
								<RadioGroupPrimitive
									value={selectedIds[0] ?? null}
									onValueChange={(value) => {
										if (typeof value === 'string') handleSingleSelect(value);
									}}
									render={rowsContent}
								/>
							{/if}
						</div>
					{/key}
				</div>
			</div>

			<!-- Footer — outside the morphing region, so the animating height never
			     clips it. Because the height is a real layout value (not a
			     transform), the footer reflows frame-by-frame and rides the morph
			     in lockstep. -->
			{#if showFooter}
				<div class={cn('pt-1', compact ? 'px-3.5 sm:px-4 pb-1.5' : 'px-4 sm:px-5 pb-2')}>
					<div class="flex items-center justify-between gap-2 -mx-2 sm:-mx-3">
						<!-- Each button is wrapped in a motion.div so it fades + scales
						     when it appears/disappears (e.g. Continue on multi-select).
						     popLayout pops the exiting button out of flow so its
						     neighbours slide to their new spot *at the same time* it fades
						     (not sequentially). The group is `relative` so the popped
						     (absolutely positioned) button stays put instead of flying to
						     the page origin. -->
						<!-- Left cluster: Back, then any validation error. flex-1 so the
						     error fills the row up to the right-hand buttons; min-w-0 lets
						     a long message wrap instead of overflowing. -->
						<div
							class="relative flex flex-1 min-w-0 items-center gap-2"
							{@attach backPresence.attach}
						>
							{#if showBack}
								<div
									style={motionStyle(backMotion)}
									{@attach motion(backMotion)}
									{@attach layoutPosition(() => ({ transition: footerButtonMotion.transition }))}
									out:presence={footerButtonExit}
								>
									<!-- Bare ← icon via the Button's icon slot, so it gets the
									     proper tighter icon-side padding. -->
									<Button
										variant="ghost"
										size="sm"
										leadingIcon={ArrowLeftKey}
										onclick={handleBack}
										class="pl-3 sm:pl-2"
									>
										Back
									</Button>
								</div>
							{/if}
							<!-- Validation error — left-aligned at the content edge (the
							     px-2/sm:px-3 cancels the row's -mx), or just after Back when
							     present. Conditionally rendered (no exit animation) so
							     clearing it on edit removes the node immediately instead of
							     leaving an invisible spacer. Rendered through Base UI
							     Field.Error so its generated id is registered on the Field
							     and auto-appears in the textarea's aria-describedby;
							     `match` pins it visible while our submit-time validation
							     (handleOtherSubmit) has an error standing. -->
							{#if freeTextError}
								<Field.Error match render={errorText}>
									{freeTextError}
								</Field.Error>
							{/if}
						</div>
						<div class="relative flex items-center gap-2" {@attach actionsPresence.attach}>
							{#if showSkip}
								<div
									style={motionStyle(skipMotion)}
									{@attach motion(skipMotion)}
									{@attach layoutPosition(() => ({ transition: footerButtonMotion.transition }))}
									out:presence={footerButtonExit}
								>
									<!-- Bare → icon via the Button's icon slot (mirror of Back). -->
									<Button
										variant="ghost"
										size="sm"
										trailingIcon={ArrowRightKey}
										onclick={handleSkip}
										class="pr-3 sm:pr-2"
									>
										{skipLabel}
									</Button>
								</div>
							{/if}
							{#if showSubmit}
								<div
									style={motionStyle(submitMotion)}
									{@attach motion(submitMotion)}
									{@attach layoutPosition(() => ({ transition: footerButtonMotion.transition }))}
									out:presence={footerButtonExit}
								>
									<!-- The shortcut chip acts as a trailing icon, so tighten
									     the right padding to match the Button's iconRight on
									     desktop. The chip is hidden on mobile, so restore
									     symmetric padding there. -->
									<Button
										variant="primary"
										size="sm"
										onclick={isFreeText ? handleOtherSubmit : handleMultiNext}
										disabled={isFreeText
											? otherText.trim().length === 0
											: selectedIds.length === 0 && otherText.trim().length === 0}
										class="pr-3 sm:pr-2"
									>
										<span class="inline-flex items-center gap-1.5">
											{question.nextLabel ?? (safeIndex >= total - 1 ? 'Finish' : 'Continue')}
											<!-- Shortcut hint — replaces the trailing arrow. Sits
											     inside the button so it dims with the disabled
											     state. ⌘↵ on macOS, ⌃↵ elsewhere. Desktop-only:
											     mobile has no physical keyboard to trigger it. -->
											<span class="hidden sm:contents">
												<ShortcutChip tone="inverted" children={isMac ? '⌘↵' : '⌃↵'} />
											</span>
										</span>
									</Button>
								</div>
							{/if}
						</div>
					</div>
				</div>
			{/if}
		</Field.Root>
	</div>
{/snippet}

{#if !question}
	<div
		bind:this={ref}
		class={cn('w-full max-w-[520px] p-5 bg-card border border-border', shape.container, className)}
		{...rest}
	>
		<p
			class="text-[length:var(--fs-body,13px)] leading-[var(--lh-body,20px)] text-muted-foreground"
		>
			No questions.
		</p>
	</div>
{:else if size}
	<!-- A size prop pins the whole flow (rows, chips, footer) to one ladder
	     step; otherwise it follows the surrounding SizeProvider. -->
	<SizeProvider {size}>{@render root()}</SizeProvider>
{:else}
	{@render root()}
{/if}
