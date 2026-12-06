// Ported from mickadesign/fluid-functionalism app/docs/select/page.tsx @ 033f95e7 (the code samples)
// Svelte: the samples live outside the page because Vite's dependency scan reads import
// lines out of a .svelte file's script as text, strings included, and $lib in a sample
// fails it.

export const basicCode = `<script lang="ts">
  import {
    Select,
    SelectTrigger,
    SelectContent,
    SelectItem,
  } from '$lib/components/ui/select';

  let value = $state('');
</script>

<Select {value} onValueChange={(v) => (value = v)}>
  <SelectTrigger placeholder="Select a fruit…" />
  <SelectContent>
    <SelectItem index={0} value="apple">Apple</SelectItem>
    <SelectItem index={1} value="banana">Banana</SelectItem>
    <SelectItem index={2} value="cherry">Cherry</SelectItem>
    <SelectItem index={3} value="mango">Mango</SelectItem>
  </SelectContent>
</Select>`;

export const variantsCode = `<script lang="ts">
  import {
    Select,
    SelectTrigger,
    SelectContent,
    SelectItem,
  } from '$lib/components/ui/select';
</script>

<!-- Bordered (default) -->
<Select>
  <SelectTrigger variant="bordered" placeholder="Bordered" />
  <SelectContent>
    <SelectItem index={0} value="a">Option A</SelectItem>
    <SelectItem index={1} value="b">Option B</SelectItem>
  </SelectContent>
</Select>

<!-- Borderless -->
<Select>
  <SelectTrigger variant="borderless" placeholder="Borderless" />
  <SelectContent>
    <SelectItem index={0} value="a">Option A</SelectItem>
    <SelectItem index={1} value="b">Option B</SelectItem>
  </SelectContent>
</Select>`;

export const iconsCode = `<script lang="ts">
  import {
    Select,
    SelectTrigger,
    SelectContent,
    SelectItem,
  } from '$lib/components/ui/select';
  import { Sun, Moon, Monitor } from '@lucide/svelte';

  let theme = $state('system');
  const themeIcons = { light: Sun, dark: Moon, system: Monitor };
  const ThemeIcon = $derived(themeIcons[theme] ?? Monitor);
</script>

<Select value={theme} onValueChange={(v) => (theme = v)}>
  <SelectTrigger icon={ThemeIcon} placeholder="Theme" />
  <SelectContent>
    <SelectItem index={0} value="system" icon={Monitor}>System</SelectItem>
    <SelectItem index={1} value="light" icon={Sun}>Light</SelectItem>
    <SelectItem index={2} value="dark" icon={Moon}>Dark</SelectItem>
  </SelectContent>
</Select>`;

export const groupsCode = `<script lang="ts">
  import {
    Select,
    SelectTrigger,
    SelectContent,
    SelectItem,
    SelectGroup,
    SelectLabel,
    SelectSeparator,
  } from '$lib/components/ui/select';
  import { Mail, Bell, Shield, User } from '@lucide/svelte';
</script>

<Select>
  <SelectTrigger placeholder="Settings…" />
  <SelectContent>
    <SelectGroup>
      <SelectLabel>Account</SelectLabel>
      <SelectItem index={0} value="profile" icon={User}>Profile</SelectItem>
      <SelectItem index={1} value="email" icon={Mail}>Email</SelectItem>
    </SelectGroup>
    <SelectSeparator />
    <SelectGroup>
      <SelectLabel>Preferences</SelectLabel>
      <SelectItem index={2} value="notifications" icon={Bell}>Notifications</SelectItem>
      <SelectItem index={3} value="privacy" icon={Shield}>Privacy</SelectItem>
    </SelectGroup>
  </SelectContent>
</Select>`;

export const timezoneCode = `<script lang="ts">
  import {
    Select,
    SelectTrigger,
    SelectContent,
    SelectItem,
  } from '$lib/components/ui/select';
  import { Globe } from '@lucide/svelte';

  let timezone = $state('');
</script>

<Select value={timezone} onValueChange={(v) => (timezone = v)}>
  <SelectTrigger icon={Globe} placeholder="Select timezone…" />
  <SelectContent>
    <SelectItem index={0} value="utc-8">(UTC-8) Pacific Time</SelectItem>
    <SelectItem index={1} value="utc-7">(UTC-7) Mountain Time</SelectItem>
    <SelectItem index={2} value="utc-6">(UTC-6) Central Time</SelectItem>
    <SelectItem index={3} value="utc-5">(UTC-5) Eastern Time</SelectItem>
    <SelectItem index={4} value="utc-4">(UTC-4) Atlantic Time</SelectItem>
    <SelectItem index={5} value="utc-3">(UTC-3) Buenos Aires</SelectItem>
    <SelectItem index={6} value="utc-1">(UTC-1) Azores</SelectItem>
    <SelectItem index={7} value="utc+0">(UTC+0) London</SelectItem>
    <SelectItem index={8} value="utc+1">(UTC+1) Paris</SelectItem>
    <SelectItem index={9} value="utc+2">(UTC+2) Helsinki</SelectItem>
    <SelectItem index={10} value="utc+3">(UTC+3) Moscow</SelectItem>
    <SelectItem index={11} value="utc+5:30">(UTC+5:30) Mumbai</SelectItem>
    <SelectItem index={12} value="utc+8">(UTC+8) Singapore</SelectItem>
    <SelectItem index={13} value="utc+9">(UTC+9) Tokyo</SelectItem>
    <SelectItem index={14} value="utc+10">(UTC+10) Sydney</SelectItem>
    <SelectItem index={15} value="utc+12">(UTC+12) Auckland</SelectItem>
  </SelectContent>
</Select>`;

export const errorCode = `<script lang="ts">
  import {
    Select,
    SelectTrigger,
    SelectContent,
    SelectItem,
  } from '$lib/components/ui/select';

  let role = $state('');
</script>

<Select value={role} onValueChange={(v) => (role = v)}>
  <SelectTrigger
    placeholder="Select a role…"
    error="Please select a role to continue."
  />
  <SelectContent>
    <SelectItem index={0} value="admin">Admin</SelectItem>
    <SelectItem index={1} value="editor">Editor</SelectItem>
    <SelectItem index={2} value="viewer">Viewer</SelectItem>
  </SelectContent>
</Select>`;

export const disabledCode = `<script lang="ts">
  import {
    Select,
    SelectTrigger,
    SelectContent,
    SelectItem,
  } from '$lib/components/ui/select';
</script>

<!-- Disabled trigger -->
<Select disabled>
  <SelectTrigger placeholder="Disabled" />
  <SelectContent>
    <SelectItem index={0} value="a">Option A</SelectItem>
  </SelectContent>
</Select>

<!-- Disabled individual items -->
<Select>
  <SelectTrigger placeholder="Some disabled…" />
  <SelectContent>
    <SelectItem index={0} value="a">Available</SelectItem>
    <SelectItem index={1} value="b" disabled>Unavailable</SelectItem>
    <SelectItem index={2} value="c">Available</SelectItem>
  </SelectContent>
</Select>`;
