// Ported from mickadesign/fluid-functionalism app/docs/input-group/page.tsx @ 6c7bfa59 (the code samples)
// Svelte: the samples live outside the page because Vite's dependency scan reads import
// lines out of a .svelte file's script as text, strings included, and $lib in a sample
// fails it.

export const basicCode = `<script lang="ts">
  import { InputGroup, InputField } from '$lib/components/ui/input-group';
  import { Search } from '@lucide/svelte';

  let value = $state('');
</script>

<InputGroup>
  <InputField
    index={0}
    label="Search"
    placeholder="Search teamspaces..."
    icon={Search}
    bind:value
  />
</InputGroup>`;

export const multipleCode = `<script lang="ts">
  import { InputGroup, InputField } from '$lib/components/ui/input-group';
  import { Mail } from '@lucide/svelte';

  let name = $state('');
  let email = $state('');
</script>

<InputGroup>
  <InputField
    index={0}
    label="Name"
    placeholder="Your name"
    bind:value={name}
  />
  <InputField
    index={1}
    label="Email"
    placeholder="you@example.com"
    icon={Mail}
    bind:value={email}
  />
</InputGroup>`;

export const errorCode = `<InputGroup>
  <InputField
    index={0}
    label="Email"
    placeholder="you@example.com"
    icon={Mail}
    bind:value={email}
    error="Please enter a valid email address."
  />
</InputGroup>`;
