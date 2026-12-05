<!-- Ported from mickadesign/fluid-functionalism app/docs/skill/page.tsx @ 6c7bfa59 -->
<script lang="ts">
	// Svelte: the skill is this port's, fluid-functionalism-svelte, so the title names it. The
	// install prompt names the site it is copied from (the skill's `<site>`). No analytics:
	// upstream's `track` call has no counterpart on this site.
	import DocPage from '#lib/docs/doc-page.svelte';
	import DocSection from '#lib/docs/doc-section.svelte';
	import { skillInstallPrompt } from '#lib/docs/install-brief.js';
	import { skillEntry } from '#lib/docs/components.js';
	import SkillExamples from './skill-examples.svelte';
	import Timeline from './timeline.svelte';

	/** What it does: 1 line per job. The detail lives in SKILL.md. */
	const JOBS: Array<{ title: string; body: string }> = [
		{ title: 'Read your stack', body: 'To understand your project.' },
		{ title: 'Suggests 2 to 5 upgrades', body: 'Ranked by what your users will notice.' },
		{ title: 'Aligns your UI', body: 'Installs what fits, matches the rest.' },
	];
</script>

<svelte:head>
	<title>Skill · Fluid Functionalism for Svelte</title>
</svelte:head>

<DocPage
	title="/fluid-functionalism-svelte skill"
	slug="skill"
	installNote="One prompt for your coding agent: it installs the skill, then audits your project with it."
	installPrompt={skillInstallPrompt}
	description={skillEntry.description}
>
	<DocSection title="What it does">
		<Timeline steps={JOBS} />
	</DocSection>

	<DocSection title="What it knows">
		<p class="text-site-body text-muted-foreground">
			The craft behind every component, distilled from its implementation and code comments: exact
			values, interaction rules, edge cases, and why each detail matters. Once the FF components are
			in place, your agent uses this knowledge to apply the final layer of craft to your interface,
			from spacing and alignment to motion and feedback.
		</p>
	</DocSection>

	<SkillExamples />
</DocPage>
