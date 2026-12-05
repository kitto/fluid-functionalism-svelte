// Ported from mickadesign/fluid-functionalism app/docs/switch/page.tsx @ 033f95e7 (the code samples)
// Svelte: the samples live outside the page because Vite's dependency scan reads import
// lines out of a .svelte file's script as text, strings included, and $lib in a sample
// fails it.

export const basicCode = `<script lang="ts">
  import { Switch } from '$lib/components/ui/switch';

  let checked = $state(false);
</script>

<Switch
  label="Notifications"
  {checked}
  onToggle={() => (checked = !checked)}
/>`;

export const disabledCode = `<Switch
  label="Disabled option"
  checked={false}
  onToggle={() => {}}
  disabled
/>`;
