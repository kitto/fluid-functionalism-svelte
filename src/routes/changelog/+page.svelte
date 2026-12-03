<!-- Ours: where the port stands against upstream. Month-by-month entries arrive with the sync
     pipeline, one per upstream changelog month, each linking its sync PR. -->
<script lang="ts">
	import { fontWeights } from '#lib/font-weight.js';
	import state from '../../../.upstream/state.json';
</script>

<svelte:head>
	<title>Changelog · Fluid Functionalism for Svelte</title>
</svelte:head>

<div class="py-20 sm:py-28 w-full max-w-[680px] mx-auto mt-12 lg:mt-0 flex flex-col gap-8 px-6">
	<div>
		<h1
			class="text-site-display text-foreground leading-none mb-2"
			style:font-variation-settings={fontWeights.bold}
		>
			Changelog
		</h1>
		<p class="text-site-body text-muted-foreground">
			This port follows upstream's changelog month by month. Each month lands as one sync pull
			request.
		</p>
	</div>
	<dl class="grid grid-cols-[max-content_1fr] gap-x-6 gap-y-2 text-site-body">
		<dt class="text-muted-foreground">Synced through</dt>
		<dd class="text-foreground">{state.month ?? 'not yet'}</dd>
		<dt class="text-muted-foreground">Upstream commit</dt>
		<dd>
			<a
				class="font-mono text-site-caption text-foreground underline underline-offset-4"
				href="{state.upstream}/commit/{state.sha}">{state.sha}</a
			>
		</dd>
	</dl>
</div>
