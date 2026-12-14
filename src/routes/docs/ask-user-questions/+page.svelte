<!-- Ported from mickadesign/fluid-functionalism app/docs/ask-user-questions/page.tsx @ d26eb157 -->
<script lang="ts">
	// Svelte: ReplayableExample is a snippet that re-keys its example on Replay. The Playground
	// section waits for the playgrounds (not in version 1).
	import {
		AskUserQuestions,
		type AskUserAnswer,
		type AskUserQuestion,
	} from '#lib/components/ui/ask-user-questions/index.js';
	import { useIcon } from '#lib/icon-context/index.js';
	import ComponentPreview from '#lib/docs/component-preview.svelte';
	import PropsTable from '#lib/docs/props-table.svelte';
	import DocPage from '#lib/docs/doc-page.svelte';
	import DocSection from '#lib/docs/doc-section.svelte';
	import {
		componentProps,
		questionProps,
		optionProps,
		answerProps,
	} from '#lib/docs/api/ask-user-questions.js';
	import {
		chipLeftCode,
		chipLeftQuestions,
		controlledCode,
		freeTextCode,
		freeTextQuestions,
		multiSelectCode,
		multiSelectQuestions,
		multipleCode,
		multipleQuestions,
		otherCode,
		otherQuestions,
		skipCode,
		skipQuestions,
		stackedCode,
		stackedQuestions,
		validateCode,
		validateQuestions,
	} from './examples.js';

	const rotateIcon = useIcon('rotate-ccw');
	const RotateIcon = $derived(rotateIcon());

	// Each example's replay count: bumping it remounts the example, clearing its state.
	let replayKeys = $state<Record<string, number>>({});
	const replay = (code: string, onReset?: () => void) => () => {
		onReset?.();
		replayKeys[code] = (replayKeys[code] ?? 0) + 1;
	};

	let index = $state(0);
	let answers = $state<Record<string, AskUserAnswer>>({});
</script>

<svelte:head>
	<title>AskUserQuestions · Fluid Functionalism for Svelte</title>
</svelte:head>

{#snippet replayIcon()}
	<RotateIcon size={16} strokeWidth={1.5} />
{/snippet}

<!--
  Wraps a ComponentPreview with a Replay button that fully resets the demo.
  Bumps a replay key to remount the example (clears all internal state), and
  optionally invokes `onReset` for parents that own controlled state.
-->
{#snippet replayable(code: string, demo: import('svelte').Snippet, onReset?: () => void)}
	<ComponentPreview
		{code}
		align="bottom"
		minHeightClass="min-h-[560px]"
		padding="responsive"
		playbackButton={{ icon: replayIcon, tooltip: 'Replay', onClick: replay(code, onReset) }}
	>
		{#key replayKeys[code] ?? 0}
			{@render demo()}
		{/key}
	</ComponentPreview>
{/snippet}

{#snippet example(code: string, questions: AskUserQuestion[])}
	{#snippet demo()}
		<AskUserQuestions {questions} />
	{/snippet}
	{@render replayable(code, demo)}
{/snippet}

{#snippet controlled()}
	<AskUserQuestions
		questions={multipleQuestions}
		bind:currentIndex={index}
		bind:answers
		onComplete={() => (index = 0)}
	/>
{/snippet}

<DocPage
	title="AskUserQuestions"
	slug="ask-user-questions"
	description="Stepped question flow with 2–5 options, single or multi-select, inline 'other' input, optional skip, and multi-question navigation."
>
	<DocSection title="Multiple questions">
		{@render example(multipleCode, multipleQuestions)}
	</DocSection>

	<DocSection title="Multi-select">
		{@render example(multiSelectCode, multiSelectQuestions)}
	</DocSection>

	<DocSection title="With other">
		{@render example(otherCode, otherQuestions)}
	</DocSection>

	<DocSection title="Free text">
		{@render example(freeTextCode, freeTextQuestions)}
	</DocSection>

	<DocSection title="Free text validation">
		{@render example(validateCode, validateQuestions)}
	</DocSection>

	<DocSection title="Skippable">
		{@render example(skipCode, skipQuestions)}
	</DocSection>

	<DocSection title="Chip on left">
		{@render example(chipLeftCode, chipLeftQuestions)}
	</DocSection>

	<DocSection title="Stacked layout">
		{@render example(stackedCode, stackedQuestions)}
	</DocSection>

	<DocSection title="Controlled">
		{@render replayable(controlledCode, controlled, () => {
			index = 0;
			answers = {};
		})}
	</DocSection>

	<DocSection title="API Reference — AskUserQuestions">
		<PropsTable props={componentProps} />
	</DocSection>

	<DocSection title="API Reference — AskUserQuestion">
		<PropsTable props={questionProps} />
	</DocSection>

	<DocSection title="API Reference — AskUserOption">
		<PropsTable props={optionProps} />
	</DocSection>

	<DocSection title="API Reference — AskUserAnswer">
		<PropsTable props={answerProps} />
	</DocSection>
</DocPage>
