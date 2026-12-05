<!-- Ported from mickadesign/fluid-functionalism lib/docs/accent.tsx @ 033f95e7 (AccentProvider) -->
<script lang="ts">
	/**
	 * Docs-site-only: the accent (--fluid-accent) behind every focus ring and
	 * accented detail, set from the right panel or A. The preset is a "Make them
	 * yours" setting (SettingsPersistence writes its cookie); a custom color has
	 * its own cookie, written here once the color settles. Either way the color
	 * lands inline on <html>, which app.html's head script also sets from the
	 * cookies, so the first paint has it.
	 */
	import { untrack, type Snippet } from 'svelte';
	import { accentCss, accentHex, presetForHex, type AccentPreset } from '#lib/accent.js';
	import { customAccentCookie } from './site-settings.js';
	import { setAccentContext, useDarkScheme } from './accent.svelte.js';

	let {
		defaultPreset,
		defaultCustom,
		children,
	}: { defaultPreset: AccentPreset; defaultCustom: string | null; children: Snippet } = $props();

	let preset = $state(untrack(() => defaultPreset));
	let custom = $state<string | null>(untrack(() => defaultCustom));
	const dark = $derived.by(useDarkScheme());
	const hex = $derived(accentHex(preset, custom, dark));
	const css = $derived(accentCss(preset, custom));

	$effect(() => {
		document.documentElement.style.setProperty('--fluid-accent', css);
	});

	// The custom color's cookie, written once the color settles: a picker drag
	// changes it every frame. Nothing is written until it differs from what the
	// page started with, so a first visit sets no cookie.
	let written = untrack(() => defaultCustom);
	$effect(() => {
		const next = custom;
		if (next === written) return;
		const id = setTimeout(() => {
			written = next;
			document.cookie = customAccentCookie(next);
		}, 250);
		return () => clearTimeout(id);
	});

	function setPreset(next: AccentPreset) {
		preset = next;
		custom = null;
	}

	setAccentContext({
		get preset() {
			return preset;
		},
		get custom() {
			return custom;
		},
		get hex() {
			return hex;
		},
		get dark() {
			return dark;
		},
		setPreset,
		setColor(next: string) {
			const match = presetForHex(next);
			if (match) {
				setPreset(match);
				return;
			}
			custom = next.toUpperCase();
		},
	});
</script>

{@render children()}
