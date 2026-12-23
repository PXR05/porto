<script lang="ts">
	import { onMount } from 'svelte';
	import WidgetFrame from './WidgetFrame.svelte';

	const FULL_TOTAL = 50_000;
	const ROW_H = 34;
	const VIEW_H = 204;
	const ARTISTS = ['Nujabes', 'Lamp', 'Fishmans', 'toe', 'Casiopea', 'Uyama Hiroto', 'Haruka Nakamura'];
	const TITLES = ['Horizon', 'Reflection', 'Static', 'Drift', 'Signal', 'Echo', 'Midnight', 'Feather'];

	let total = $state(FULL_TOTAL);
	let scrollTop = $state(0);
	let velocity = $state(0);
	let overscan = $state<0 | 3>(3);
	let speedMode = $state<'cruise' | 'fast' | 'warp'>('cruise');
	let autoScroll = $state(false);
	let naiveMode = $state(false);
	let recycleCount = $state(0);
	let liveFrameMs = $state(16.7);
	let scroller = $state<HTMLDivElement | null>(null);
	let towerEl = $state<HTMLDivElement | null>(null);
	let draggingTower = $state(false);
	let clampNote = $state('');
	let prevFirstVisible = 0;

	const maxScroll = $derived(Math.max(0, (total - 6) * ROW_H));
	const SPEED_PX: Record<'cruise' | 'fast' | 'warp', number> = { cruise: 95, fast: 440, warp: 3600 };

	onMount(() => {
		let raf = 0;
		let last = performance.now();
		let stutterAccum = 0;
		let smoothMs = 16.7;

		function tick(now: number) {
			const rawMs = now - last;
			const dt = Math.min(0.05, rawMs / 1000);
			last = now;
			smoothMs = smoothMs * 0.9 + Math.min(50, rawMs) * 0.1;
			liveFrameMs = smoothMs;

			if (naiveMode && autoScroll) {
				stutterAccum += dt;
				if (stutterAccum < 0.11) {
					raf = requestAnimationFrame(tick);
					return;
				}
				stutterAccum = 0;
			}

			let next = scrollTop;
			if (Math.abs(velocity) > 8) {
				next = scrollTop + velocity * dt;
				velocity *= Math.pow(0.14, dt);
				if (next < 0) {
					next = 0;
					velocity = 0;
				} else if (next > maxScroll) {
					next = maxScroll;
					velocity = 0;
				}
			} else if (autoScroll && !draggingTower && maxScroll > 0) {
				velocity = 0;
				const stepDt = naiveMode ? 0.11 : dt;
				next = (scrollTop + stepDt * SPEED_PX[speedMode]) % maxScroll;
			}

			if (next !== scrollTop) {
				scrollTop = next;
				if (scroller) scroller.scrollTop = next;
			}

			const curFirst = Math.floor(scrollTop / ROW_H);
			if (curFirst !== prevFirstVisible) {
				recycleCount += Math.min(Math.abs(curFirst - prevFirstVisible), 12);
				prevFirstVisible = curFirst;
			}

			raf = requestAnimationFrame(tick);
		}
		raf = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(raf);
	});

	const visibleCount = Math.ceil(VIEW_H / ROW_H);
	const firstVisible = $derived(Math.floor(scrollTop / ROW_H));
	const startIdx = $derived(Math.max(0, firstVisible - overscan));
	const endIdx = $derived(Math.min(total - 1, firstVisible + visibleCount + overscan - 1));
	const poolSize = $derived(visibleCount + overscan * 2);

	const mountedRows = $derived.by(() => {
		const out = [];
		for (let i = startIdx; i <= endIdx; i++) {
			out.push({
				index: i,
				slot: i % poolSize,
				inView: i >= firstVisible && i < firstVisible + visibleCount,
				title: `${TITLES[(i * 5) % TITLES.length]} #${String(i + 1).padStart(5, '0')}`,
				artist: ARTISTS[i % ARTISTS.length]
			});
		}
		return out;
	});

	const physicalSlots = $derived.by(() => {
		const bySlot = new Map<number, (typeof mountedRows)[number]>();
		for (const row of mountedRows) bySlot.set(row.slot, row);
		return Array.from({ length: poolSize }, (_, s) => ({ slot: s, row: bySlot.get(s) ?? null }));
	});

	const scrollRatio = $derived(maxScroll > 0 ? scrollTop / maxScroll : 0);

	function takeManualControl() {
		autoScroll = false;
		velocity = 0;
	}

	function onScrollerScroll() {
		if (!scroller || autoScroll || Math.abs(velocity) > 8 || draggingTower) return;
		scrollTop = scroller.scrollTop;
	}

	function scrubTower(clientY: number) {
		if (!towerEl || !scroller || maxScroll <= 0) return;
		const rect = towerEl.getBoundingClientRect();
		const r = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
		const target = r * maxScroll;
		scrollTop = target;
		scroller.scrollTop = target;
	}

	function demoFilterClamp() {
		autoScroll = false;
		velocity = 0;
		if (total === FULL_TOTAL) {
			const jumped = 18_399 * ROW_H;
			scrollTop = jumped;
			if (scroller) scroller.scrollTop = jumped;
			clampNote = 'Jumped to #18,400 → clamped to 0 when list shrank to 15 rows.';
			setTimeout(() => {
				total = 15;
				scrollTop = 0;
				prevFirstVisible = 0;
				if (scroller) scroller.scrollTop = 0;
			}, 450);
		} else {
			total = FULL_TOTAL;
			scrollTop = 0;
			prevFirstVisible = 0;
			if (scroller) scroller.scrollTop = 0;
			clampNote = '';
		}
	}
</script>

<WidgetFrame
	caption="Scroll the list, drag the 50k tower bar, toggle overscan, or run Filter → 15 to see scroll clamping. Naive-mode stall cadence is simulated."
>
	<div class="border-border/55 flex flex-wrap items-center justify-between gap-2 border-b pb-3 text-xs">
		<div class="flex flex-wrap items-center gap-1.5">
			<button
				type="button"
				onclick={() => {
					velocity = 0;
					autoScroll = !autoScroll;
				}}
				class="border px-2.5 py-1 {autoScroll ? 'border-foreground bg-foreground text-background' : 'border-border/70 bg-background text-foreground'}"
			>
				{autoScroll ? 'Pause' : 'Auto'}
			</button>
			{#each ['cruise', 'fast', 'warp'] as const as mode}
				<button
					type="button"
					onclick={() => {
						speedMode = mode;
						autoScroll = true;
						velocity = 0;
					}}
					class="border px-2 py-1 capitalize {speedMode === mode && autoScroll
						? 'border-foreground bg-foreground text-background'
						: 'border-border/70 bg-background text-muted-foreground'}"
				>
					{mode}
				</button>
			{/each}
		</div>

		<div class="flex flex-wrap items-center gap-1.5">
			<button
				type="button"
				onclick={() => (overscan = overscan === 3 ? 0 : 3)}
				class="border px-2.5 py-1 {overscan === 0 ? 'border-rust bg-rust text-primary-foreground' : 'border-teal bg-teal text-primary-foreground'}"
			>
				Overscan {overscan}
			</button>
			<button
				type="button"
				onclick={demoFilterClamp}
				class="border px-2.5 py-1 {total === 15 ? 'border-mustard bg-mustard text-foreground' : 'border-border/70 bg-background text-foreground'}"
			>
				{total === 15 ? 'Reset 50k' : 'Filter → 15'}
			</button>
			<button
				type="button"
				onclick={() => (naiveMode = !naiveMode)}
				class="border px-2.5 py-1 {naiveMode ? 'border-rust bg-rust text-primary-foreground' : 'border-border/70 bg-background text-muted-foreground'}"
			>
				{naiveMode ? 'Naive sim ON' : 'Naive sim'}
			</button>
		</div>
	</div>

	<div class="grid grid-cols-3 gap-2 text-xs">
		<div>
			<div class="text-muted-foreground text-[11px] font-medium">Mounted</div>
			<div class="font-term_mono text-sm font-semibold tabular-nums sm:text-base {naiveMode ? 'text-rust' : 'text-teal'}">
				{naiveMode ? total.toLocaleString('en-US') : `${mountedRows.length} / ${total.toLocaleString('en-US')}`}
			</div>
		</div>
		<div>
			<div class="text-muted-foreground text-[11px] font-medium">Recycled</div>
			<div class="font-term_mono text-foreground text-sm font-semibold tabular-nums sm:text-base">
				{naiveMode ? '0' : recycleCount.toLocaleString('en-US')}
			</div>
		</div>
		<div>
			<div class="text-muted-foreground text-[11px] font-medium">{naiveMode ? 'Sim stall' : 'rAF interval'}</div>
			<div class="font-term_mono text-sm font-semibold tabular-nums sm:text-base {naiveMode ? 'text-rust' : 'text-teal'}">
				{naiveMode ? '~9 FPS' : `${liveFrameMs.toFixed(1)} ms`}
			</div>
		</div>
	</div>

	{#if clampNote}
		<div class="text-foreground font-semibold text-xs">{clampNote}</div>
	{/if}

	<div class="grid gap-3 sm:grid-cols-12">
		<div class="flex flex-col items-center gap-1 sm:col-span-2">
			<span class="text-muted-foreground text-[11px] font-semibold">{total === FULL_TOTAL ? '50k' : '15 rows'}</span>
			<div
				bind:this={towerEl}
				role="slider"
				tabindex="0"
				aria-label="Position inside virtual list"
				aria-valuemin={1}
				aria-valuemax={total}
				aria-valuenow={firstVisible + 1}
				onpointerdown={(e) => {
					draggingTower = true;
					autoScroll = false;
					velocity = 0;
					(e.currentTarget as Element).setPointerCapture(e.pointerId);
					scrubTower(e.clientY);
				}}
				onpointermove={(e) => {
					if (draggingTower) scrubTower(e.clientY);
				}}
				onpointerup={() => (draggingTower = false)}
				onpointercancel={() => (draggingTower = false)}
				class="border-border/70 bg-background relative w-full cursor-ns-resize touch-none border select-none"
				style:height="{VIEW_H}px"
			>
				<div class="text-muted-foreground pointer-events-none absolute inset-0 flex flex-col justify-between p-1 text-[10px] font-semibold">
					<span>1</span>
					<span>{Math.round(total / 2).toLocaleString('en-US')}</span>
					<span>{total.toLocaleString('en-US')}</span>
				</div>
				<div
					class="pointer-events-none absolute right-0.5 left-0.5 border-2 {naiveMode ? 'border-rust bg-rust/20' : 'border-teal bg-teal/20'}"
					style:top="calc({(scrollRatio * 100).toFixed(2)}% - {scrollRatio * 18}px)"
					style:height="18px"
				></div>
			</div>
		</div>

		<div class="flex flex-col gap-1 sm:col-span-6">
			<span class="text-muted-foreground text-[11px] font-semibold">
				Row #{(firstVisible + 1).toLocaleString('en-US')}{overscan === 0 ? ' · 0 overscan' : ''}
			</span>
			<div
				bind:this={scroller}
				role="region"
				aria-label="Virtualized track list"
				onwheel={takeManualControl}
				onpointerdown={takeManualControl}
				ontouchstart={takeManualControl}
				onscroll={onScrollerScroll}
				class="border-border/70 bg-background relative overflow-y-auto border"
				style:height="{VIEW_H}px"
			>
				<div style:height="{total * ROW_H}px" class="relative w-full">
					{#each mountedRows as row (row.index)}
						<div
							class="border-border/40 absolute right-0 left-0 flex items-center justify-between border-b px-2.5 text-xs"
							style:top="{row.index * ROW_H}px"
							style:height="{ROW_H}px"
						>
							<span class="truncate">
								<span class="text-muted-foreground mr-1.5 text-[11px] tabular-nums">{row.index + 1}</span>
								<span class="font-semibold">{row.title}</span>
								<span class="text-muted-foreground"> · {row.artist}</span>
							</span>
							<span class="font-term_mono text-teal ml-2 shrink-0 text-[11px] font-semibold">S{row.slot}</span>
						</div>
					{/each}
				</div>
			</div>
		</div>

		<div class="flex flex-col gap-1 sm:col-span-4">
			<span class="text-muted-foreground text-[11px] font-semibold">DOM slots</span>
			<div class="border-border/70 bg-background grid grid-cols-2 content-start gap-1 border p-1.5" style:height="{VIEW_H}px">
				{#each physicalSlots as s}
					<div
						class="flex items-center justify-between border px-1.5 py-1 text-[11px] font-semibold {s.row?.inView
							? 'border-teal/70 bg-teal/15 text-foreground'
							: s.row
								? 'border-mustard/70 bg-mustard/20 text-foreground border-dashed'
								: 'border-border/40 text-muted-foreground'}"
					>
						<span>S{s.slot}</span>
						<span class="tabular-nums">{s.row ? `#${s.row.index + 1}` : 'idle'}</span>
					</div>
				{/each}
			</div>
		</div>
	</div>
</WidgetFrame>
