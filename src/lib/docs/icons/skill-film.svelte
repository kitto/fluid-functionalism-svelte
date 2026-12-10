<!-- Ported from mickadesign/fluid-functionalism lib/docs/icons/sections.tsx @ d26eb157 (SkillFilm) -->
<script lang="ts">
	/** The skill at work: its heading, the film, and the steps following along.
	 *  `origin` is where the film is served from ("" on the icon site itself). */
	// Svelte: FilmVideo is the <video> below, its effect beside it.
	import FilmSteps from './film-steps.svelte';
	import SectionHeading from './section-heading.svelte';
	import SkillName from './skill-name.svelte';
	import { ICONS_SITE, useTileRadius } from './sections.svelte.js';

	let { origin = ICONS_SITE }: { origin?: string } = $props();

	let video = $state<HTMLVideoElement | null>(null);
	const radius = useTileRadius();

	/** The fluid-functionalism-icons skill, prompt to icon: a rendered film
	 *  served by icons.fluidfunctionalism.com, so no drawing reaches the browser. It plays
	 *  muted on a loop while in view, and holds its first frame for reduced
	 *  motion. */
	$effect(() => {
		const el = video;
		if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		const observer = new IntersectionObserver(
			([entry]) => {
				if (entry.isIntersecting) el.play().catch(() => {});
				else el.pause();
			},
			{ threshold: 0.25 },
		);
		observer.observe(el);
		return () => observer.disconnect();
	});
</script>

<SectionHeading>
	{#snippet title()}
		Missing an icon?
		<br />
		Type <SkillName wrap />
	{/snippet}
</SectionHeading>
<div class="@container flex flex-col gap-3 md:col-span-2">
	<div
		style:border-radius={radius.tile}
		class="relative aspect-video overflow-hidden border border-border bg-background"
	>
		<video
			bind:this={video}
			src="{origin}/icons/prompt-in-icon-out.mp4"
			poster="{origin}/icons/prompt-in-icon-out.jpg"
			muted
			loop
			playsinline
			preload="metadata"
			aria-label="An icon is asked for in a chat, drawn as six drafts, made in three corner styles, and lands in its card"
			class="absolute inset-0 size-full object-cover"
		></video>
	</div>
	<FilmSteps video={() => video} />
</div>
