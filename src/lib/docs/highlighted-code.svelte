<!-- Ours: a sample Shiki colored at build time (highlight.server.ts), drawn as markup. The
     same tree Shiki's codeToHtml writes, so app.css's .shiki rule picks the theme. -->
<script lang="ts">
	import type { HighlightedCode } from './highlighted.js';

	let { code }: { code: HighlightedCode } = $props();
</script>

<!-- One line: whitespace inside <pre> is the code's. -->
<pre class="shiki shiki-themes github-dark github-light" style={code.style}><code
		>{#each code.lines as line, i (i)}{#if i > 0}{'\n'}{/if}<span class="line"
				>{#each line as [text, style], j (j)}<span style={code.styles[style]}>{text}</span
					>{/each}</span
			>{/each}</code
	></pre>
