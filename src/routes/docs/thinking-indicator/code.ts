// Ported from mickadesign/fluid-functionalism app/docs/thinking-indicator/page.tsx @ d26eb157 (the code samples)
// Svelte: the samples live outside the page because Vite's dependency scan reads import
// lines out of a .svelte file's script as text, strings included, and $lib in a sample
// fails it.

export const basicCode = `<script lang="ts">
  import { ThinkingIndicator } from '$lib/components/ui/thinking-indicator';
</script>

<ThinkingIndicator />`;
