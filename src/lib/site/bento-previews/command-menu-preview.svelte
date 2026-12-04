<!-- Ported from mickadesign/fluid-functionalism app/components/bento-previews.tsx @ 6c7bfa59 (CommandMenuPreview) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { Elevated } from '#lib/elevated/index.js';
	import {
		CommandMenu,
		CommandMenuInput,
		CommandMenuList,
		CommandMenuEmpty,
	} from '#lib/components/ui/command-menu/index.js';
	import {
		COMMAND_MENU_COPY,
		COMMAND_MENU_SUGGESTIONS,
		useCommandMenuItems,
	} from '#lib/docs/command-menu-items.js';

	const shape = useShape();
	const items = $derived.by(useCommandMenuItems());
</script>

<!-- The tile shows the essence: the field, the suggested rows with their
     caps, and the rows fading into the list's scroll edge. Tabs and the hint
     footer stay on the docs page. A large tile, so the panel runs tall
     enough to show the first groups; its own height caps the list. -->
<Elevated
	offset={2}
	shadowLevel={3}
	class={cn('flex max-h-[440px] w-full max-w-[520px] flex-col overflow-hidden', shape.container)}
>
	<CommandMenu {items} suggestions={COMMAND_MENU_SUGGESTIONS}>
		<CommandMenuInput placeholder={COMMAND_MENU_COPY.placeholder} />
		<CommandMenuList>
			<CommandMenuEmpty>{COMMAND_MENU_COPY.empty}</CommandMenuEmpty>
		</CommandMenuList>
	</CommandMenu>
</Elevated>
