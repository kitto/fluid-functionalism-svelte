// Ported from mickadesign/fluid-functionalism app/docs/input-copy/page.tsx @ d26eb157 (the code samples)
// Svelte: the samples live outside the page because Vite's dependency scan reads import
// lines out of a .svelte file's script as text, strings included, and $lib in a sample
// fails it.

const IMPORT = `<script lang="ts">
  import { InputCopy } from '$lib/components/ui/input-copy';
</script>`;

export const basicCode = `${IMPORT}

<InputCopy value="npx shadcn@latest add https://www.fluidfunctionalism.com/r/input-copy.json" />`;

export const labelCode = `${IMPORT}

<InputCopy
  label="Install command"
  value="npx shadcn@latest add https://www.fluidfunctionalism.com/r/input-copy.json"
/>`;

export const buttonVariantCode = `${IMPORT}

<InputCopy
  variant="button"
  value="npx shadcn@latest add https://www.fluidfunctionalism.com/r/input-copy.json"
/>`;

export const alignLeftCode = `${IMPORT}

<InputCopy
  align="left"
  value="npx shadcn@latest add https://www.fluidfunctionalism.com/r/input-copy.json"
/>
<InputCopy
  variant="button"
  align="left"
  value="npx shadcn@latest add https://www.fluidfunctionalism.com/r/input-copy.json"
/>`;

export const disabledCode = `${IMPORT}

<InputCopy
  label="Invite code"
  value="ABCD-1234-EFGH"
  disabled
/>`;

export const callbackCode = `<script lang="ts">
  import { InputCopy } from '$lib/components/ui/input-copy';

  let copyCount = $state(0);
</script>

<InputCopy
  label="Share link"
  value="https://fluidfunctionalism.com/r/input-copy"
  onCopy={() => (copyCount += 1)}
/>

<p>Copied {copyCount} times</p>`;
