// Ported from mickadesign/fluid-functionalism app/docs/code-block/page.tsx @ 6c7bfa59 (the code samples)
// Svelte: the samples live outside the page because Vite's dependency scan reads import
// lines out of a .svelte file's script as text, strings included, and $lib in a sample
// fails it.

export const SAMPLE = `export function Greeting({ name }: { name: string }) {
  return <p>Hello, {name}.</p>;
}`;

export const OUTPUT = `> next build

   Creating an optimized production build ...
 ✓ Compiled successfully in 4.1s
 ✓ Generating static pages (58/58)

Route (app)                    Size   First Load JS
┌ ○ /                       4.2 kB         118 kB
├ ○ /docs/button            2.9 kB         131 kB
└ ○ /docs/code-block        1.7 kB         112 kB`;

export const basicCode = `<script lang="ts">
  import { CodeBlock } from '$lib/components/ui/code-block';
</script>

<CodeBlock language="tsx" code={source} />

<!-- Numbered lines, a file name in place of the language. -->
<CodeBlock title="greeting.tsx" code={source} lineNumbers />`;

export const highlightedCode = `<!-- +page.server.ts colors the sample while the page renders on the server:
     import { codeToHtml } from 'shiki';
     export const load = async () => ({
       html: await codeToHtml(source, { lang: 'tsx', theme: 'github-light' }),
     }); -->
<script lang="ts">
  import { CodeBlock } from '$lib/components/ui/code-block';

  let { data } = $props();
</script>

<!-- code stays the plain string: it is what the button copies. -->
<CodeBlock language="tsx" code={source}>
  <div>{@html data.html}</div>
</CodeBlock>`;

export const outputCode = `<script lang="ts">
  import { CodeBlock } from '$lib/components/ui/code-block';
</script>

<!-- Command output: wrapped, capped at 160px, no header. -->
<CodeBlock code={stdout} wrap maxHeight={160} hideHeader />`;

// Svelte: the languages Shiki colors these in at build time; the rest are Svelte. The build
// output stays plain.
export const langs = { SAMPLE: 'tsx', OUTPUT: 'text' };
