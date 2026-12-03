<!-- Ours: the shadcn-svelte install command for a registry item, with a copy button. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { useIcon } from '#lib/icon-context/index.js';

	// One registry item, or several installed by one command.
	let { slug }: { slug: string | readonly string[] } = $props();

	// The site is prerendered, so the host is only known in the browser. The registry sits at
	// /r on whatever host serves the site, and its dependencies resolve relative to the item.
	let origin = $state('');
	onMount(() => {
		origin = location.origin;
	});

	const command = $derived(
		`npx shadcn-svelte@latest add ${(typeof slug === 'string' ? [slug] : slug)
			.map((item) => `${origin}/r/${item}.json`)
			.join(' ')}`,
	);
	const copyIcon = useIcon('copy');
	const checkIcon = useIcon('check');
	let copied = $state(false);
	const Icon = $derived(copied ? checkIcon() : copyIcon());
	let timer: ReturnType<typeof setTimeout> | undefined;

	async function copy() {
		await navigator.clipboard.writeText(command);
		copied = true;
		clearTimeout(timer);
		timer = setTimeout(() => (copied = false), 1500);
	}
</script>

<div
	class="flex items-center gap-2 border border-border/60 rounded-lg pl-4 pr-1 py-1 bg-background"
>
	<code
		data-testid="install-command"
		class="min-w-0 flex-1 overflow-x-auto whitespace-nowrap bg-transparent p-0 font-mono text-site-caption text-foreground"
	>
		{command}
	</code>
	<Button
		variant="ghost"
		size="icon-compact"
		aria-label={copied ? 'Copied' : 'Copy command'}
		onclick={copy}
	>
		<Icon />
	</Button>
</div>
