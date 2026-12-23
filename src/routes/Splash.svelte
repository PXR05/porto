<script lang="ts">
	import { onMount } from 'svelte';
	import { fade } from 'svelte/transition';

	let {
		onanimationend
	}: {
		onanimationend: (event: 'show' | 'hide') => void;
	} = $props();

	const logoGrid = [
		[1, 1, 0, 0, 0, 1, 1, 1, 1, 0, 0, 0, 0, 0],
		[1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0],
		[0, 1, 1, 1, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0],
		[0, 0, 1, 1, 1, 0, 0, 0, 0, 0, 1, 1, 1, 0],
		[0, 1, 0, 1, 1, 1, 0, 0, 0, 0, 0, 1, 1, 0],
		[1, 1, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0, 1, 1],
		[1, 1, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 1, 1],
		[1, 1, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 1, 1],
		[1, 1, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 1, 1],
		[0, 1, 1, 0, 0, 0, 0, 0, 1, 1, 1, 0, 1, 0],
		[0, 1, 1, 1, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0],
		[0, 0, 1, 1, 1, 0, 0, 0, 0, 0, 1, 1, 1, 0],
		[0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1],
		[0, 0, 0, 0, 0, 1, 1, 1, 1, 0, 0, 0, 1, 1]
	];
	const logoSize = logoGrid.length;

	const SHOW_MS = 200;
	const HOLD_MS = 200;
	const HIDE_MS = 200;

	const logoCells: [number, number][] = [];
	for (let i = 0; i < logoSize; i++) {
		for (let j = 0; j < logoSize; j++) {
			if (logoGrid[i][j] === 1) {
				logoCells.push([i, j]);
			}
		}
	}

	let grid = $state(Array.from({ length: logoSize }, () => Array<boolean>(logoSize).fill(false)));
	let interactive = $state(false);
	let rafId: number | null = null;
	let holdTimer: ReturnType<typeof setTimeout> | null = null;
	let isHiding = false;
	let hasHidden = false;
	let disposed = false;

	function shuffle<T>(items: T[]): T[] {
		const result = [...items];
		for (let i = result.length - 1; i > 0; i--) {
			const j = Math.floor(Math.random() * (i + 1));
			[result[i], result[j]] = [result[j], result[i]];
		}
		return result;
	}

	function cancelPending() {
		if (rafId !== null) {
			cancelAnimationFrame(rafId);
			rafId = null;
		}
		if (holdTimer !== null) {
			clearTimeout(holdTimer);
			holdTimer = null;
		}
	}

	function animateLogo(type: 'show' | 'hide' = 'show'): Promise<void> {
		if (disposed) return Promise.resolve();
		if (type === 'hide') {
			if (isHiding || hasHidden) return Promise.resolve();
			isHiding = true;
			cancelPending();
		} else {
			cancelPending();
		}

		interactive = false;
		const target = type === 'show';
		const duration = target ? SHOW_MS : HIDE_MS;
		const cells = shuffle(logoCells);
		const total = cells.length;
		let index = 0;

		return new Promise((resolve) => {
			const start = performance.now();

			function step(now: number) {
				if (disposed) {
					rafId = null;
					resolve();
					return;
				}

				const elapsed = now - start;
				const revealedCount = Math.min(total, Math.floor((elapsed / duration) * total));

				while (index < revealedCount) {
					const [i, j] = cells[index++];
					grid[i][j] = target;
				}

				if (index < total) {
					rafId = requestAnimationFrame(step);
					return;
				}

				rafId = null;
				if (type === 'hide') {
					hasHidden = true;
				} else {
					interactive = true;
				}
				onanimationend(type);
				resolve();
			}

			rafId = requestAnimationFrame(step);
		});
	}

	onMount(() => {
		if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
			hasHidden = true;
			onanimationend('hide');
			return;
		}

		animateLogo('show').then(() => {
			if (disposed || isHiding || hasHidden) return;
			holdTimer = setTimeout(() => {
				holdTimer = null;
				animateLogo('hide');
			}, HOLD_MS);
		});

		return () => {
			disposed = true;
			cancelPending();
		};
	});

	function handleScroll(
		e: WheelEvent & {
			currentTarget: EventTarget & Window;
		}
	) {
		e.stopPropagation();
		if (e.deltaY > 0) {
			animateLogo('hide');
		}
	}
</script>

<svelte:window onwheel={(e) => handleScroll(e)} />

<button
	out:fade={{
		duration: 200
	}}
	class="bg-background absolute inset-0 grid h-full w-full place-items-center
	{!interactive ? 'pointer-events-none' : ''}"
	onclick={() => animateLogo('hide')}
	onkeydown={(e) => {
		if (e.key === 'Enter') {
			animateLogo('hide');
		}
	}}
>
	<div class="flex flex-col">
		{#each grid as row}
			<div class="flex">
				{#each row as cell}
					<span class="aspect-square size-5 sm:size-6 {cell ? 'bg-foreground' : ''}"></span>
				{/each}
			</div>
		{/each}
	</div>
</button>
