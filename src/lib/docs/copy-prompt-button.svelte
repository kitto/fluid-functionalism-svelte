<!-- Ported from mickadesign/fluid-functionalism lib/docs/copy-prompt-button.tsx @ 033f95e7 (CopyPromptButton) -->
<script lang="ts">
	/**
	 * Primary "Copy prompt" button for the Installation block of every doc
	 * page. Copies a self-contained brief for an AI coding agent (see
	 * `install-prompt.ts`). The label never changes; only the leading icon
	 * turns into a check for 2s, and a visually hidden "Copied" is read out.
	 * Svelte: `prompt` may be a function, called on click, because the site's
	 * address (part of the brief) is only known in the browser.
	 */
	import { onDestroy, setContext } from 'svelte';
	import { cn } from '#lib/utils.js';
	import { Button, type ButtonSize } from '#lib/components/ui/button/index.js';
	import CopyPromptIcon from './copy-prompt-icon.svelte';
	import { CopiedContext } from './copy-prompt.js';

	interface CopyPromptButtonProps {
		/** The prompt text written to the clipboard. */
		prompt: string | (() => string);
		/** Button text. Defaults to "Copy prompt". */
		label?: string;
		/** Button size; omitted, it follows the SizeProvider. */
		size?: ButtonSize;
		class?: string;
		/** Runs after a successful copy, e.g. for analytics. */
		onCopy?: () => void;
		/** @default "primary" */
		variant?: 'primary' | 'secondary' | 'ghost';
	}

	let {
		prompt,
		label = 'Copy prompt',
		size,
		class: className,
		onCopy,
		variant = 'primary',
	}: CopyPromptButtonProps = $props();

	let copied = $state(false);
	setContext(CopiedContext, () => copied);
	let timeout: ReturnType<typeof setTimeout> | null = null;
	onDestroy(() => {
		if (timeout) clearTimeout(timeout);
	});

	async function handleCopy() {
		const text = typeof prompt === 'function' ? prompt() : prompt;
		let ok = true;
		try {
			await navigator.clipboard.writeText(text);
		} catch {
			// Clipboard API unavailable or denied: fall back to execCommand on an
			// off-screen textarea, same as InputCopy.
			const textarea = document.createElement('textarea');
			textarea.value = text;
			textarea.setAttribute('readonly', '');
			textarea.style.position = 'fixed';
			textarea.style.opacity = '0';
			// 16px: iOS Safari zooms the page into a focused field set smaller,
			// and select() can focus this one.
			textarea.style.fontSize = '16px';
			document.body.appendChild(textarea);
			textarea.select();
			// iOS Safari's select() only moves the caret to the end; the explicit
			// range is what selects the text there, so the copy isn't empty.
			textarea.setSelectionRange(0, textarea.value.length);
			try {
				ok = document.execCommand('copy');
			} catch {
				ok = false;
			}
			document.body.removeChild(textarea);
		}
		if (!ok) return;
		onCopy?.();
		copied = true;
		if (timeout) clearTimeout(timeout);
		timeout = setTimeout(() => (copied = false), 2000);
	}
</script>

<Button
	{variant}
	leadingIcon={CopyPromptIcon}
	onclick={handleCopy}
	{size}
	class={cn('w-fit shrink-0', className)}
	aria-live="polite"
>
	{label}
	{#if copied}<span class="sr-only">Copied</span>{/if}
</Button>
