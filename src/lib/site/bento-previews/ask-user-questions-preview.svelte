<!-- Ported from mickadesign/fluid-functionalism app/components/bento-previews.tsx @ 6c7bfa59 (AskUserQuestionsPreview) -->
<script lang="ts">
	import { AskUserQuestions } from '#lib/components/ui/ask-user-questions/index.js';
	import { askUserExampleQuestions } from './ask-user-questions.js';
</script>

<!-- self-end overrides the BentoCard's `items-center` so the AskUserQuestions
     card sits flush with the bottom of the preview area — its content height
     changes per question (taller multi-select vs short single-select), so
     anchoring the bottom keeps the footer button + chip column in the same
     spot instead of drifting up and down as the user navigates. -->
<div class="w-full max-w-[420px] self-end">
	<AskUserQuestions questions={askUserExampleQuestions} />
</div>
