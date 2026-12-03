<!-- Phase 0 probe page: ask-user-questions across its modes. Ours; not a port of upstream's docs. -->
<script lang="ts">
	import {
		AskUserQuestions,
		type AskUserAnswer,
		type AskUserQuestion,
	} from '#lib/components/ui/ask-user-questions/index.js';

	const questions: AskUserQuestion[] = [
		{
			id: 'role',
			title: "What's your role?",
			options: [
				{ id: 'design', title: 'Designer', description: 'Visual / interaction' },
				{ id: 'eng', title: 'Engineer', description: 'Frontend / backend' },
				{ id: 'pm', title: 'PM', description: 'Product / program' },
			],
			allowOther: true,
		},
		{
			id: 'features',
			title: 'Which features should we prioritize?',
			multiSelect: true,
			allowOther: true,
			options: [
				{ id: 'dm', title: 'Dark mode', description: 'System-aware theme switching' },
				{ id: 'a11y', title: 'Accessibility', description: 'Screen-reader and keyboard support' },
				{ id: 'perf', title: 'Performance', description: 'Faster initial load' },
				{ id: 'i18n', title: 'Translations', description: 'Multi-language support' },
			],
		},
		{
			id: 'team',
			title: 'How big is your team?',
			layout: 'stacked',
			chipPosition: 'left',
			options: [
				{ id: 'solo', title: 'Just me', description: 'Solo founder or freelancer' },
				{ id: 'small', title: '2–10', description: 'Small team or pod' },
			],
		},
		{
			id: 'name',
			title: 'What should we call the project?',
			freeText: true,
			freeTextMultiline: false,
			skippable: false,
			freeTextValidate: (value) => (value.length < 3 ? 'Use at least 3 characters.' : null),
		},
	];

	let completed = $state<Record<string, AskUserAnswer> | null>(null);
	let compact = $state(false);
</script>

<main class="mx-auto flex max-w-2xl flex-col gap-6 px-4 py-16">
	<label class="text-body"><input type="checkbox" bind:checked={compact} /> compact</label>
	<AskUserQuestions
		data-testid="auq"
		{questions}
		size={compact ? 'compact' : undefined}
		onComplete={(answers) => (completed = answers)}
	/>
	<pre data-testid="result" class="text-caption">{completed
			? JSON.stringify(completed, null, 1)
			: ''}</pre>
</main>
