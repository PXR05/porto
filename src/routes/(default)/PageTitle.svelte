<script lang="ts">
	import { onMount } from 'svelte';
	let { text }: { text: string } = $props();

	const words = $derived.by(() => {
		let idx = 0;
		return text.split(' ').map((word) =>
			[...word].map((char) => ({
				char,
				index: idx++
			}))
		);
	});

	let levels = $state<number[]>([]);
	let nameEl = $state<HTMLHeadingElement>(null!);

	onMount(() => {
		if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;

		let frame = 0;

		function updateLevels(x: number, y: number) {
			nameEl?.querySelectorAll('span[data-char]').forEach((span, i) => {
				const rect = span.getBoundingClientRect();
				const dx = x - (rect.left + rect.width / 2);
				const dy = y - (rect.top + rect.height / 2);
				const distance = Math.hypot(dx, dy * 3.5);
				levels[i] = Math.min(5, Math.max(0, 6 - Math.ceil(distance / 20)));
			});
		}

		function onMouseMove(event: MouseEvent) {
			if (frame) return;
			frame = requestAnimationFrame(() => {
				frame = 0;
				updateLevels(event.clientX, event.clientY);
			});
		}

		window.addEventListener('mousemove', onMouseMove);
		return () => {
			window.removeEventListener('mousemove', onMouseMove);
			cancelAnimationFrame(frame);
		};
	});
</script>

<h1 aria-label={text} bind:this={nameEl} class="font-t_styled text-5xl leading-[1.15]">
	{#each words as word, wi}{#if wi > 0}{' '}{/if}<span class="inline-block whitespace-nowrap"
			>{#each word as { char, index }}<span
					data-char
					style:font-feature-settings={`'ss0${levels[index] ?? 1}'`}>{char}</span
				>{/each}</span
		>{/each}
</h1>
