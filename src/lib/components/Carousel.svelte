<script lang="ts">
	import { duration } from '#/routes/terminal/stores.ts';
	import * as CarouselUI from '#lib/components/ui/carousel/index.js';
	import type { CarouselAPI } from '#lib/components/ui/carousel/context.ts';
	import { tick, untrack } from 'svelte';
	import { prefersReducedMotion } from 'svelte/motion';

	let {
		proj,
		count,
		index = $bindable(0),
		className,
		animate = true,
		preview = false,
		fitImage = false,
		onclick = () => {}
	}: {
		proj: string;
		count: number;
		index: number;
		className?: string;
		animate?: boolean;
		preview?: boolean;
		fitImage?: boolean;
		onclick?: () => void;
	} = $props();

	let api = $state<CarouselAPI | undefined>(undefined);
	let ratios = $state<number[]>([]);
	let gallery = $state<HTMLDivElement | null>(null);
	const ratio = $derived(ratios[index] ?? 2);
	let viewportWidth = $state(0);
	const canExpand = $derived(fitImage && viewportWidth > 768);
	const expanded = $derived(canExpand && index > 0);

	$effect.pre(() => {
		if (!canExpand || !gallery) return;
		const frame = gallery;
		const slide = index;
		const ready = ratios[slide];
		const reduced = prefersReducedMotion.current;
		const before = frame.getBoundingClientRect();
		let animation: Animation | undefined;
		let cancelled = false;

		tick().then(() => {
			if (cancelled || !ready) return;
			const after = frame.getBoundingClientRect();
			if (slide > 0) {
				frame.scrollIntoView({ block: 'center', behavior: reduced ? 'instant' : 'smooth' });
			}
			if (
				reduced ||
				!after.width ||
				!after.height ||
				(before.width === after.width && before.height === after.height)
			)
				return;
			animation = frame.animate(
				[
					{ transform: `scale(${before.width / after.width}, ${before.height / after.height})` },
					{ transform: 'none' }
				],
				{ duration: 300, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
			);
		});
		return () => {
			cancelled = true;
			animation?.cancel();
		};
	});

	function measureImage(image: Element, i: number) {
		if (fitImage && image instanceof HTMLImageElement && image.naturalHeight) {
			ratios[i] = image.naturalWidth / image.naturalHeight;
		}
	}

	$effect(() => {
		const target = index;
		if (!api) return;
		const current = api.selectedScrollSnap();
		if (current !== target) {
			api.scrollTo(target);
		}
	});

	function onInit(newApi: CarouselAPI | undefined) {
		api = newApi;
		newApi?.scrollTo(
			untrack(() => index),
			true
		);
	}

	$effect(() => {
		const currentApi = api;
		if (!currentApi) return;
		const onSelect = () => {
			index = currentApi.selectedScrollSnap();
		};
		currentApi.on('select', onSelect);
		return () => {
			currentApi.off('select', onSelect);
		};
	});

	function handleKeyDown(event: KeyboardEvent) {
		if (expanded && event.key === 'Escape') {
			api?.scrollTo(0);
			return;
		}
		if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
		event.preventDefault();
		event.stopPropagation();
		if (event.key === 'ArrowLeft') api?.scrollPrev();
		else api?.scrollNext();
	}
</script>

<svelte:window bind:innerWidth={viewportWidth} />

{#snippet galleryImage(i: number)}
	<img
		alt="{proj}-{i}"
		draggable="false"
		src="/assets/{proj}_{i}.webp"
		onload={(event) => measureImage(event.currentTarget, i)}
		class="h-full w-full {preview ? 'object-contain' : 'object-cover'} object-center select-none"
	/>
{/snippet}

<CarouselUI.Root
	bind:ref={gallery}
	class="carousel-root {animate ? 'img' : ''} {className ?? ''} {fitImage
		? 'fitted origin-top self-center'
		: ''} {expanded ? 'expanded' : ''}"
	style="--duration: {animate ? $duration : 0}ms; --ratio: {ratio};"
	setApi={onInit}
	onkeydown={handleKeyDown}
	tabindex={0}
	aria-label={`${proj} image gallery`}
>
	<CarouselUI.Content class="-ms-0 h-full">
		{#each Array.from({ length: count }) as _, i}
			<CarouselUI.Item class="relative h-full ps-0">
				{#if preview}
					{@render galleryImage(i)}
				{:else}
					<button
						type="button"
						class="block h-full w-full cursor-zoom-in"
						tabindex={i === index ? 0 : -1}
						aria-label={`Preview ${proj} image ${i + 1}`}
						{onclick}
					>
						{@render galleryImage(i)}
					</button>
				{/if}
			</CarouselUI.Item>
		{/each}
	</CarouselUI.Content>
	{#if count > 1}
		<div
			class="absolute {preview
				? 'inset-x-0 bottom-6 justify-center'
				: 'top-2 right-2'} flex items-center gap-2"
		>
			<button
				type="button"
				aria-label="Previous image"
				disabled={index === 0}
				onclick={() => api?.scrollPrev()}
				class="flex size-9 items-center justify-center rounded-full bg-black/60 text-sm text-white backdrop-blur-sm hover:bg-black/80 disabled:opacity-40 sm:size-10"
				>❰</button
			>
			<span
				class="rounded-full bg-black/60 px-2.5 py-1.5 text-xs text-white sm:text-sm"
				aria-live="polite"
				aria-atomic="true">{index + 1} / {count}</span
			>
			<button
				type="button"
				aria-label="Next image"
				disabled={index === count - 1}
				onclick={() => api?.scrollNext()}
				class="flex size-9 items-center justify-center rounded-full bg-black/60 text-sm text-white backdrop-blur-sm hover:bg-black/80 disabled:opacity-40 sm:size-10"
				>❱</button
			>
		</div>
	{/if}
</CarouselUI.Root>

<style>
	:global(.carousel-root) {
		height: 100%;
		width: 100%;
		overflow: hidden;
	}

	:global(.carousel-root.fitted) {
		height: auto;
		aspect-ratio: var(--ratio);
	}

	:global(.carousel-root.fitted.expanded) {
		--gutter: clamp(1rem, 3vmin, 2rem);
		width: min(calc(100cqw - 2 * var(--gutter)), calc((100dvh - 2 * var(--gutter)) * var(--ratio)));
	}

	:global(.carousel-root [data-slot='carousel-content']) {
		height: 100%;
	}

	:global(.carousel-root [data-embla-container]) {
		height: 100%;
		touch-action: pan-y pinch-zoom;
	}

	:global(.carousel-root [data-embla-slide]) {
		height: 100%;
	}
</style>
