<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		caption,
		children
	}: {
		caption?: string;
		label?: string;
		children: Snippet;
	} = $props();
</script>

<figure
	class="widget-frame font-term_sans bg-card/55 border-border/85 text-foreground relative my-8 border px-4 py-4 text-[0.84rem] font-medium tracking-[-0.01em] [word-spacing:normal] sm:px-5 sm:py-5 [&_a:hover]:font-term_sans! [&_a:hover]:tracking-[-0.01em]! [&_button]:cursor-pointer [&_button]:font-semibold [&_button]:transition-colors [&_button:hover]:font-term_sans! [&_button:hover]:tracking-[-0.01em]! [&_button:focus-visible]:outline-2 [&_button:focus-visible]:outline-offset-2 [&_button:focus-visible]:outline-rust [&_input[type='range']:focus-visible]:outline-2 [&_input[type='range']:focus-visible]:outline-offset-2 [&_input[type='range']:focus-visible]:outline-rust [&_svg_text]:font-term_sans [&_svg_text]:font-semibold [[role='slider']:focus-visible]:outline-2 [[role='slider']:focus-visible]:outline-offset-2 [[role='slider']:focus-visible]:outline-rust"
>
	<div class="space-y-4">
		{@render children()}
	</div>

	{#if caption}
		<figcaption
			class="border-border/55 text-muted-foreground mt-4 border-t pt-3 text-xs leading-relaxed font-medium"
		>
			{caption}
		</figcaption>
	{/if}
</figure>

<style>
	.widget-frame :global(input[type='range']) {
		-webkit-appearance: none;
		appearance: none;
		height: 5px;
		background: color-mix(in hsl, var(--border) 55%, var(--background));
		outline: none;
	}

	.widget-frame :global(input[type='range']::-webkit-slider-thumb) {
		-webkit-appearance: none;
		appearance: none;
		width: 14px;
		height: 18px;
		background: var(--foreground);
		border: 2px solid var(--background);
		cursor: grab;
	}

	.widget-frame :global(input[type='range']::-webkit-slider-thumb:active) {
		cursor: grabbing;
		background: var(--rust);
	}

	.widget-frame :global(input[type='range']::-moz-range-thumb) {
		width: 14px;
		height: 18px;
		border-radius: 0;
		background: var(--foreground);
		border: 2px solid var(--background);
		cursor: grab;
	}
</style>
