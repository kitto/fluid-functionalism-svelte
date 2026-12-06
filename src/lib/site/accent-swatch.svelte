<!-- Ported from mickadesign/fluid-functionalism app/components/site-command-menu.tsx @ 033f95e7 (AccentSwatch) -->
<script lang="ts">
	/** Each accent preset's own color in place of an icon: a round swatch in
	 *  the icon's box, three quarters of it across so it sits level with the
	 *  line icons around it, edged like the color picker's tiles. */
	/** `color` is any CSS color: a preset's light-dark() follows the theme. */
	let {
		color,
		size = 16,
		class: className,
	}: { color: string; size?: number; class?: string } = $props();
</script>

<span
	aria-hidden="true"
	class={`flex items-center justify-center ${className ?? ''}`}
	style:width={`${size}px`}
	style:height={`${size}px`}
>
	<span
		class="rounded-full shadow-[inset_0_0_0_1px_rgba(127,127,127,0.25)]"
		style:width={`${size * 0.75}px`}
		style:height={`${size * 0.75}px`}
		style:background-color={color}
	></span>
</span>
